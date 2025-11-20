import {
  createSuccessEmbed,
  createErrorEmbed,
  createWarningEmbed
} from '../../../utils/createEmbed.js';
import { COIN_CONFIG } from '../utils/config.js';
import { shopService } from '../services/index.js';
import { COIN_MESSAGES } from '../utils/messages.js';
import { logger } from '../../../utils/logger.js';

export default {
  name: 'buy',
  aliases: ['mua'],
  description: 'Mua album từ cửa hàng',

  async execute(message, args) {
    try {
      // Validation 1: Check album ID provided
      const albumId = args[0]?.toUpperCase();
      if (!albumId) {
        const embed = createWarningEmbed({
          title: COIN_MESSAGES.INFO.BUY.MISSING_INFO.title,
          description: COIN_MESSAGES.INFO.BUY.MISSING_INFO.description
        });
        return message.reply({ embeds: [embed] });
      }

      // Debug: Log albumId
      logger.info(`User: ${message.author.username}, albumId: "${albumId}"`, {
        module: 'BuyCommand',
        function: 'execute',
        user: message.author.id
      });

      // Prepare result variable
      let result;

      // Check if this is an upgrade purchase
      if (albumId.startsWith('UPGRADE_')) {
        // This is an upgrade purchase
        const upgrade = await shopService.getUpgradeById(albumId);
        if (!upgrade) {
          const embed = createWarningEmbed({
            title: 'Gói nâng cấp không tồn tại',
            description: `Gói nâng cấp **${albumId}** không tồn tại.`
          });
          return message.reply({ embeds: [embed] });
        }

        // Purchase upgrade
        result = await shopService.purchaseUpgrade(message.author.id, albumId);
        logger.info(`Upgrade result: ${JSON.stringify(result)}`, {
          module: 'BuyCommand',
          function: 'execute',
          user: message.author.id
        });
      } else if (shopService.getAlbumById(albumId)) {
        // This is an album purchase
        // Purchase album
        result = await shopService.purchaseAlbum(message.author.id, albumId, message.member);
        logger.info(`Album result: ${JSON.stringify(result)}`, {
          module: 'BuyCommand',
          function: 'execute',
          user: message.author.id
        });
      } else {
        // Invalid album ID format
        const embed = createWarningEmbed({
          title: 'ID không hợp lệ',
          description: `ID **${albumId}** không hợp lệ. Sử dụng ID từ cửa hàng (.shop album hoặc .shop booster)`
        });
        return message.reply({ embeds: [embed] });
      }

      // Handle purchase result
      if (!result || !result.success) {
        switch (result.error) {
          case 'ALREADY_OWNED': {
            const album = shopService.getAlbumById(albumId);
            const embed = createWarningEmbed({
              title: COIN_MESSAGES.INFO.BUY.ALREADY_OWNED.title,
              description: COIN_MESSAGES.INFO.BUY.ALREADY_OWNED.description(album.name)
            });
            return message.reply({ embeds: [embed] });
          }

          case 'ALREADY_HAS_HIGHER_MULTIPLIER': {
            const embed = createWarningEmbed({
              title: 'Đã có gói cao hơn',
              description: 'Bạn đã có gói nâng cấp cao hơn hoặc bằng gói này rồi.'
            });
            return message.reply({ embeds: [embed] });
          }

          case 'UPGRADE_NOT_FOUND': {
            const embed = createWarningEmbed({
              title: 'Gói nâng cấp không tồn tại',
              description: `Gói nâng cấp **${albumId}** không tồn tại.`
            });
            return message.reply({ embeds: [embed] });
          }

          case 'INSUFFICIENT_BALANCE': {
            if (albumId.startsWith('UPGRADE_')) {
              const upgrade = await shopService.getUpgradeById(albumId);
              const shortBy = upgrade.cost - result.currentBalance;
              const embed = createErrorEmbed({
                title: COIN_MESSAGES.INFO.BUY.INSUFFICIENT_BALANCE.title,
                description: COIN_MESSAGES.INFO.BUY.INSUFFICIENT_BALANCE.description(
                  upgrade.cost.toLocaleString(),
                  result.currentBalance.toLocaleString(),
                  shortBy.toLocaleString()
                )
              });
              return message.reply({ embeds: [embed] });
            } else {
              const album = shopService.getAlbumById(albumId);
              const shortBy = album.value - result.currentBalance;
              const embed = createErrorEmbed({
                title: COIN_MESSAGES.INFO.BUY.INSUFFICIENT_BALANCE.title,
                description: COIN_MESSAGES.INFO.BUY.INSUFFICIENT_BALANCE.description(
                  album.value.toLocaleString(),
                  result.currentBalance.toLocaleString(),
                  shortBy.toLocaleString()
                )
              });
              return message.reply({ embeds: [embed] });
            }
          }

          case 'USER_NOT_FOUND': {
            const embed = createErrorEmbed({
              title: COIN_MESSAGES.INFO.BUY.USER_NOT_FOUND.title,
              description: COIN_MESSAGES.INFO.BUY.USER_NOT_FOUND.description
            });
            return message.reply({ embeds: [embed] });
          }

          case 'DATABASE_ERROR':
          default: {
            const embed = createErrorEmbed({
              title: COIN_MESSAGES.ERRORS.DATABASE_ERROR.title,
              description: COIN_MESSAGES.ERRORS.DATABASE_ERROR.description
            });
            return message.reply({ embeds: [embed] });
          }
        }
      }

      // Success - create notification embed
      let embed;

      if (albumId.startsWith('UPGRADE_')) {
        // Upgrade purchase success
        const fields = [
          {
            name: '🎯 GÓI NÂNG CẤP',
            value: `**${result.data.upgradeName}**\n`,
            inline: false
          },
          {
            name: '📊 THAY ĐỔI',
            value: `Trước: **${result.data.oldMultiplier}x**\nSau: **${result.data.newMultiplier}x**`,
            inline: true
          },
          {
            name: '💰 SỐ DƯ MỚI',
            value: `**${result.data.newBalance.toLocaleString()}** ${COIN_CONFIG.EMOJI_MIXX_COIN}`,
            inline: true
          }
        ];

        embed = createSuccessEmbed({
          title: '🎉 NÂNG CẤP THÀNH CÔNG!',
          fields
        });
      } else {
        // Album purchase success
        const album = shopService.getAlbumById(albumId);
        const fields = [
          {
            name: COIN_MESSAGES.INFO.BUY.SUCCESS.ALBUM_FIELD,
            value: `${album.emoji} **${album.name}**`,
            inline: false
          },
          {
            name: COIN_MESSAGES.INFO.BUY.SUCCESS.BALANCE_FIELD,
            value: `**${result.data.newBalance.toLocaleString()}** ${COIN_CONFIG.EMOJI_MIXX_COIN}`,
            inline: true
          },
          {
            name: COIN_MESSAGES.INFO.BUY.SUCCESS.TOTAL_ALBUMS_FIELD,
            value: `**${result.data.totalAlbums}** album`,
            inline: true
          }
        ];

        // Add role info if applicable
        if (result.data.roleId) {
          fields.push({
            name: COIN_MESSAGES.INFO.BUY.SUCCESS.ROLE_FIELD,
            value: `<@&${result.data.roleId}>`,
            inline: false
          });
        }

        embed = createSuccessEmbed({
          title: COIN_MESSAGES.INFO.BUY.SUCCESS.title,
          description: COIN_MESSAGES.INFO.BUY.SUCCESS.description(
            message.author.toString(),
            album.name
          ),
          fields
        });
      }

      await message.reply({ embeds: [embed] });
    } catch (error) {
      logger.error('Lỗi lệnh buy', error, {
        module: 'BuyCommand',
        function: 'execute',
        user: message.author?.id
      });
      const errorEmbed = createErrorEmbed({
        title: COIN_MESSAGES.INFO.BUY.ERROR.title,
        description: COIN_MESSAGES.INFO.BUY.ERROR.description
      });
      await message.reply({ embeds: [errorEmbed] });
    }
  }
};
