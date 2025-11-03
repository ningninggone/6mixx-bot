import { createErrorEmbed, createInfoEmbed } from '../../utils/createEmbed.js';

export default {
  name: 'loghelp',
  aliases: ['lh', 'logh'],
  description: 'Hiển thị hướng dẫn thiết lập hệ thống log',

  async execute(message) {
    try {
      const prefix = process.env.DEFAULT_PREFIX ?? '.';

      const embed = createInfoEmbed({
        title: 'HƯỚNG DẪN HỆ THỐNG LOG',
        description:
          'Hệ thống log ghi lại các sự kiện chỉnh sửa/xóa tin nhắn và hành động moderation (timeout, untimeout, kick, ban, unban).',
        fields: [
          {
            name: 'THIẾT LẬP',
            value:
              `\`${prefix}log message <kênh_log> <kênh1> <kênh2>,...\` - Log chỉnh sửa/xóa tin nhắn\n` +
              `\`${prefix}log mute <kênh_log> <kênh1> <kênh2>,...\` - Log moderation (timeout, untimeout, kick, ban, unban)`,
            inline: false,
          },
          {
            name: 'CÁCH DÙNG',
            value:
              '1) Chỉ Admin mới dùng được lệnh `log`.\n' +
              '2) `<kênh_log>` là kênh đích nhận log.\n' +
              '3) `<kênh1> <kênh2>,...` là danh sách kênh nguồn cần theo dõi (có thể mention hoặc ID, cho phép tách bằng dấu phẩy).\n' +
              '4) Nếu không khai báo kênh nguồn, hệ thống theo dõi toàn bộ kênh.',
            inline: false,
          },
          {
            name: 'VÍ DỤ',
            value:
              `• \`${prefix}log message #logs #general #memes,123456789012345678\`\n` +
              `• \`${prefix}log mute 987654321098765432 111,222,333\``,
            inline: false,
          },
        ],
      });

      await message.reply({ embeds: [embed] });
    } catch (error) {
      console.error('❌ Lỗi lệnh loghelp:', error);
      const errorEmbed = createErrorEmbed({
        title: 'KHÔNG THỂ TẢI HƯỚNG DẪN',
        description:
          'Đã xảy ra lỗi khi hiển thị hướng dẫn. Vui lòng thử lại sau hoặc liên hệ Quản trị viên.',
      });
      await message.reply({ embeds: [errorEmbed] });
    }
  },
};
