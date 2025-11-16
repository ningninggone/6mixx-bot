import {
  createSuccessEmbed,
  createErrorEmbed,
  createWarningEmbed
} from '../../../utils/createEmbed.js';
import { COIN_CONFIG } from '../utils/config.js';
import { shopService } from '../services/index.js';
import { COIN_MESSAGES } from '../utils/messages.js';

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
          title: COIN_MESSAGES.INFO.BUY.MISSING_INFO.TITLE,
          description: COIN_MESSAGES.INFO.BUY.MISSING_INFO.DESCRIPTION
        });
        return message.reply({ embeds: [embed] });
      }

      // Validation 2: Check if album exists
      const album = shopService.getAlbumById(albumId);
      if (!album) {
        const embed = createWarningEmbed({
          title: COIN_MESSAGES.INFO.BUY.ALBUM_NOT_FOUND.TITLE,
          description: COIN_MESSAGES.INFO.BUY.ALBUM_NOT_FOUND.DESCRIPTION(albumId)
        });
        return message.reply({ embeds: [embed] });
      }

      // Purchase album
      const result = await shopService.purchaseAlbum(message.author.id, albumId, message.member);

      // Handle purchase result
      if (!result.success) {
        switch (result.error) {
          case 'ALREADY_OWNED': {
            const embed = createWarningEmbed({
              title: COIN_MESSAGES.INFO.BUY.ALREADY_OWNED.TITLE,
              description: COIN_MESSAGES.INFO.BUY.ALREADY_OWNED.DESCRIPTION(album.name)
            });
            return message.reply({ embeds: [embed] });
          }

          case 'INSUFFICIENT_BALANCE': {
            const shortBy = album.value - result.currentBalance;
            const embed = createErrorEmbed({
              title: COIN_MESSAGES.INFO.BUY.INSUFFICIENT_BALANCE.TITLE,
              description: COIN_MESSAGES.INFO.BUY.INSUFFICIENT_BALANCE.DESCRIPTION(
                album.value.toLocaleString(),
                result.currentBalance.toLocaleString(),
                shortBy.toLocaleString()
              )
            });
            return message.reply({ embeds: [embed] });
          }

          case 'USER_NOT_FOUND': {
            const embed = createErrorEmbed({
              title: COIN_MESSAGES.INFO.BUY.USER_NOT_FOUND.TITLE,
              description: COIN_MESSAGES.INFO.BUY.USER_NOT_FOUND.DESCRIPTION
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

      const embed = createSuccessEmbed({
        title: COIN_MESSAGES.INFO.BUY.SUCCESS.TITLE,
        description: COIN_MESSAGES.INFO.BUY.SUCCESS.DESCRIPTION(
          message.author.toString(),
          album.name
        ),
        fields
      });

      await message.reply({ embeds: [embed] });
    } catch (error) {
      console.error('❌ Lỗi lệnh buy:', error);
      const errorEmbed = createErrorEmbed({
        title: COIN_MESSAGES.INFO.BUY.ERROR.TITLE,
        description: COIN_MESSAGES.INFO.BUY.ERROR.DESCRIPTION
      });
      await message.reply({ embeds: [errorEmbed] });
    }
  }
};
