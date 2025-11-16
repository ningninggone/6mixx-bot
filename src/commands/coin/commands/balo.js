import { createInfoEmbed, createWarningEmbed } from '../../../utils/createEmbed.js';
import { shopService, coinService } from '../services/index.js';
import { COIN_CONFIG } from '../utils/config.js';

export default {
  name: 'balo',
  aliases: ['bag', 'inventory', 'inv', 'collection', 'tui'],
  description: 'Xem balo và các album bạn đã sưu tập',

  async execute(message) {
    try {
      const userId = message.author.id;

      // Get user's albums
      const result = await shopService.getUserAlbums(userId);

      if (!result.success) {
        if (result.error === 'USER_NOT_FOUND') {
          const embed = createWarningEmbed({
            title: '🎒 BALO TRỐNG',
            description: 'Bạn chưa có tài khoản coin. Hãy chat để nhận coin và bắt đầu mua album!'
          });
          return message.reply({ embeds: [embed] });
        }

        const embed = createWarningEmbed({
          title: 'LỖI',
          description: 'Không thể tải thông tin balo. Vui lòng thử lại sau.'
        });
        return message.reply({ embeds: [embed] });
      }

      const ownedAlbums = result.albums;

      // If user has no albums
      if (ownedAlbums.length === 0) {
        const balance = await coinService.getUserBalance(userId);
        const embed = createInfoEmbed({
          title: '🎒 BALO TRỐNG',
          description:
            'Bạn chưa mua album nào!\n\n' +
            `**Số dư hiện tại:** ${balance.toLocaleString()} ${COIN_CONFIG.EMOJI_MIXX_COIN}\n\n` +
            '💡 Dùng lệnh `.shop` để xem danh sách album có thể mua!',
          fields: [
            {
              name: '🛒 Cách mua album',
              value:
                '• Xem cửa hàng: `.shop`\n• Mua album: `.buy <ID_ALBUM>`\n• Ví dụ: `.buy NMXX_ADM_22`',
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
        title: `🎒 BALO CỦA ${message.author.username}`,
        description: albumList,
        fields: [
          {
            name: '📊 Thống kê',
            value:
              `**Tổng số album:** ${albumDetails.length}/8\n` +
              `**Tổng giá trị:** ${totalValue.toLocaleString()} ${COIN_CONFIG.EMOJI_MIXX_COIN}\n` +
              `**Số dư hiện tại:** ${balance.toLocaleString()} ${COIN_CONFIG.EMOJI_MIXX_COIN}`,
            inline: false
          }
        ],
        footer: {
          text:
            albumDetails.length < 8
              ? 'Dùng .shop để xem thêm album!'
              : 'Bạn đã sưu tập đủ tất cả album! 🎉'
        }
      });

      await message.reply({ embeds: [embed] });
    } catch (error) {
      console.error('❌ Lỗi lệnh balo:', error);
      const errorEmbed = createWarningEmbed({
        title: 'LỖI',
        description: 'Có lỗi không xác định xảy ra. Vui lòng thử lại sau.'
      });
      await message.reply({ embeds: [errorEmbed] });
    }
  }
};
