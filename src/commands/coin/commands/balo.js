import { createInfoEmbed, createWarningEmbed } from '../../../utils/createEmbed.js';
import { shopService, coinService } from '../services/index.js';
import { COIN_CONFIG } from '../utils/config.js';
import { COIN_MESSAGES } from '../utils/messages.js';
import { logger } from '../../../utils/logger.js';

export default {
  name: 'balo',
  aliases: ['tui'],
  description: 'Xem balo và các album bạn đã sưu tập',

  async execute(message) {
    try {
      const userId = message.author.id;

      // Get user's albums
      const result = await shopService.getUserAlbums(userId);

      if (!result.success) {
        if (result.error === 'USER_NOT_FOUND') {
          const embed = createWarningEmbed({
            title: COIN_MESSAGES.INFO.BALO.EMPTY_TITLE,
            description: COIN_MESSAGES.INFO.BALO.EMPTY_DESCRIPTION_NO_ACCOUNT
          });
          return message.reply({ embeds: [embed] });
        }

        const embed = createWarningEmbed({
          title: COIN_MESSAGES.ERRORS.DATABASE_ERROR.title,
          description: COIN_MESSAGES.ERRORS.DATABASE_ERROR.description
        });
        return message.reply({ embeds: [embed] });
      }

      const ownedAlbums = result.albums;

      // If user has no albums
      if (ownedAlbums.length === 0) {
        const balance = await coinService.getUserBalance(userId);
        const embed = createInfoEmbed({
          title: COIN_MESSAGES.INFO.BALO.EMPTY_TITLE,
          description: COIN_MESSAGES.INFO.BALO.EMPTY_DESCRIPTION_WITH_ACCOUNT(
            balance,
            COIN_CONFIG.EMOJI_MIXX_COIN
          ),
          fields: [
            {
              name: COIN_MESSAGES.INFO.BALO.BUY_GUIDE.NAME,
              value: COIN_MESSAGES.INFO.BALO.BUY_GUIDE.VALUE,
              inline: false
            }
          ]
        });
        return message.reply({ embeds: [embed] });
      }

      // Get full album details for each owned album
      const albumDetails = ownedAlbums
        .map(owned => {
          const album = shopService.getAlbumById(owned.albumId);
          if (!album) return null;

          const purchaseDate = new Date(owned.purchasedAt).toLocaleDateString('vi-VN', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric'
          });

          return {
            ...album,
            purchasedAt: purchaseDate
          };
        })
        .filter(album => album !== null);

      // Create album list display
      const albumList = albumDetails
        .map((album, index) => {
          return `**${index + 1}.** ${album.emoji} **${album.name}**\n   ├ ID: \`${album.id}\`\n   ├ Giá trị: ${album.value.toLocaleString()} ${COIN_CONFIG.EMOJI_MIXX_COIN}\n   └ Mua ngày: ${album.purchasedAt}`;
        })
        .join('\n\n');

      // Calculate total value
      const totalValue = albumDetails.reduce((sum, album) => sum + album.value, 0);

      // Get current balance
      const balance = await coinService.getUserBalance(userId);

      const embed = createInfoEmbed({
        title: COIN_MESSAGES.INFO.BALO.title(message.author.username),
        description: albumList,
        fields: [
          {
            name: COIN_MESSAGES.INFO.BALO.STATS_FIELD_NAME,
            value: COIN_MESSAGES.INFO.BALO.STATS_FIELD_VALUE(
              albumDetails.length,
              totalValue,
              COIN_CONFIG.EMOJI_MIXX_COIN,
              balance
            ),
            inline: false
          }
        ],
        footer: {
          text:
            albumDetails.length < 8
              ? COIN_MESSAGES.INFO.BALO.FOOTER_INCOMPLETE
              : COIN_MESSAGES.INFO.BALO.FOOTER_COMPLETED
        }
      });

      await message.reply({ embeds: [embed] });
    } catch (error) {
      logger.error('Lỗi lệnh balo', error, {
        module: 'BaloCommand',
        function: 'execute',
        user: message.author?.id
      });
      const errorEmbed = createWarningEmbed({
        title: COIN_MESSAGES.ERRORS.UNKNOWN_ERROR.title,
        description: COIN_MESSAGES.ERRORS.UNKNOWN_ERROR.description
      });
      await message.reply({ embeds: [errorEmbed] });
    }
  }
};
