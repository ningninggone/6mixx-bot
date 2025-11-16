import { createInfoEmbed } from '../../../utils/createEmbed.js';
import { shopService } from '../services/index.js';
import { COIN_CONFIG } from '../utils/config.js';

export default {
  name: 'shop',
  aliases: ['s', 'muahang', 'store', 'cuahang', 'ch'],
  description: 'Hiển thị cửa hàng album',

  async execute(message) {
    try {
      // Get all albums from shop service
      const albums = shopService.getAllAlbums();

      // Create album list
      const albumList = albums
        .map(album => {
          const price = album.value.toLocaleString();
          return `${album.emoji} **${album.name}**\n\`${album.id}\` - **${price}** ${COIN_CONFIG.EMOJI_MIXX_COIN}`;
        })
        .join('\n\n');

      const embed = createInfoEmbed({
        title: 'CỬA HÀNG ALBUM',
        description:
          'Mua album để sưu tập và nhận role đặc biệt!\n\n' +
          '**DANH SÁCH ALBUM**\n' +
          albumList +
          '\n\n' +
          '**Cách mua:**\n' +
          '• Sử dụng lệnh `.buy <ID_ALBUM>`\n' +
          '• Ví dụ: `.buy NMXX_ADM_22`\n\n' +
          '**Phần thưởng:**\n' +
          '• Mỗi album bạn mua sẽ giúp bạn nhận role đặc biệt\n' +
          '• Càng nhiều album, role càng cao cấp!',
        fields: [
          {
            name: 'Lưu ý',
            value:
              '• Mỗi album chỉ mua được 1 lần\n' +
              '• Bạn có thể sở hữu tất cả các album\n' +
              '• Role sẽ tự động cập nhật khi bạn mua thêm album',
            inline: false
          }
        ]
      });

      await message.reply({ embeds: [embed] });
    } catch (error) {
      console.error('❌ Lỗi lệnh shop:', error);
      const errorEmbed = createInfoEmbed({
        title: 'LỖI',
        description: 'Không thể tải cửa hàng. Vui lòng thử lại sau.'
      });
      await message.reply({ embeds: [errorEmbed] });
    }
  }
};
