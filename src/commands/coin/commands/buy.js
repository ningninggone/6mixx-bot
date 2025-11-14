import {
  createSuccessEmbed,
  createErrorEmbed,
  createWarningEmbed
} from '../../../utils/createEmbed.js';
import { COIN_CONFIG } from '../../../config/coin.js';
import { shopService } from '../services/index.js';

export default {
  name: 'buy',
  aliases: ['mua', 'purchase'],
  description: 'Mua album từ cửa hàng',

  async execute(message, args) {
    try {
      // Validation 1: Check album ID provided
      const albumId = args[0]?.toUpperCase();
      if (!albumId) {
        const embed = createWarningEmbed({
          title: 'THIẾU THÔNG TIN',
          description:
            '**Cách dùng:** `.buy <ID_ALBUM>`\n\n' +
            '**Ví dụ:** `.buy NMXX_ADM_22`\n\n' +
            '💡 Dùng lệnh `.shop` để xem danh sách album và ID!'
        });
        return message.reply({ embeds: [embed] });
      }

      // Validation 2: Check if album exists
      const album = shopService.getAlbumById(albumId);
      if (!album) {
        const embed = createWarningEmbed({
          title: 'ALBUM KHÔNG TỒN TẠI',
          description:
            `Không tìm thấy album với ID **${albumId}**\n\n` +
            '💡 Dùng lệnh `.shop` để xem danh sách album có sẵn!'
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
              title: 'ĐÃ SỞ HỮU ALBUM',
              description: `Bạn đã sở hữu album **${album.name}** rồi!`
            });
            return message.reply({ embeds: [embed] });
          }

          case 'INSUFFICIENT_BALANCE': {
            const embed = createErrorEmbed({
              title: 'KHÔNG ĐỦ COIN',
              description:
                `Bạn cần **${album.value.toLocaleString()}** ${COIN_CONFIG.EMOJI_MIXX_COIN} để mua album này\n` +
                `Số dư hiện tại: **${result.currentBalance.toLocaleString()}** ${COIN_CONFIG.EMOJI_MIXX_COIN}\n` +
                `Còn thiếu: **${(album.value - result.currentBalance).toLocaleString()}** ${COIN_CONFIG.EMOJI_MIXX_COIN}`
            });
            return message.reply({ embeds: [embed] });
          }

          case 'USER_NOT_FOUND': {
            const embed = createErrorEmbed({
              title: 'TÀI KHOẢN KHÔNG TỒN TẠI',
              description: 'Bạn chưa có tài khoản coin. Hãy chat để nhận coin!'
            });
            return message.reply({ embeds: [embed] });
          }

          case 'DATABASE_ERROR':
          default: {
            const embed = createErrorEmbed({
              title: 'LỖI CƠ SỞ DỮ LIỆU',
              description: 'Có lỗi khi xử lý. Vui lòng thử lại sau.'
            });
            return message.reply({ embeds: [embed] });
          }
        }
      }

      // Success - create notification embed
      const fields = [
        {
          name: '💿 Album đã mua',
          value: `${album.emoji} **${album.name}**`,
          inline: false
        },
        {
          name: '💰 Số dư còn lại',
          value: `**${result.data.newBalance.toLocaleString()}** ${COIN_CONFIG.EMOJI_MIXX_COIN}`,
          inline: true
        },
        {
          name: '📀 Tổng số album',
          value: `**${result.data.totalAlbums}** album`,
          inline: true
        }
      ];

      // Add role info if applicable
      if (result.data.roleId) {
        fields.push({
          name: '🎁 Role nhận được',
          value: `<@&${result.data.roleId}>`,
          inline: false
        });
      }

      const embed = createSuccessEmbed({
        title: '✅ MUA ALBUM THÀNH CÔNG',
        description: `Chúc mừng ${message.author}! Bạn đã mua thành công album **${album.name}**!`,
        fields
      });

      await message.reply({ embeds: [embed] });
    } catch (error) {
      console.error('❌ Lỗi lệnh buy:', error);
      const errorEmbed = createErrorEmbed({
        title: 'LỖI',
        description: 'Có lỗi không xác định xảy ra. Vui lòng thử lại sau.'
      });
      await message.reply({ embeds: [errorEmbed] });
    }
  }
};

