import { createErrorEmbed, createInfoEmbed } from '../../utils/createEmbed.js';

export default {
  name: 'greethelp',
  aliases: ['gh', 'greeth'],
  description: 'Hiển thị hướng dẫn thiết lập hệ thống greet',

  async execute(message) {
    try {
      const prefix = process.env.DEFAULT_PREFIX ?? '.';

      const embed = createInfoEmbed({
        title: 'HƯỚNG DẪN HỆ THỐNG GREET',
        description:
          'Hệ thống greet gửi thông báo khi thành viên tham gia hoặc rời server.',
        fields: [
          {
            name: 'THIẾT LẬP',
            value:
              `\`${prefix}greet hello <kênh_log> <message>\` - Thiết lập kênh + thông điệp chào mừng\n` +
              `\`${prefix}greet goodbye <kênh_log> <message>\` - Thiết lập kênh + thông điệp tạm biệt`,
            inline: false,
          },
          {
            name: 'CÁCH DÙNG',
            value:
              '1) Chỉ Admin mới dùng được lệnh `greet`.\n' +
              '2) `<message>` có thể dùng placeholder `<tag>` để mention thành viên.\n' +
              '3) Ví dụ: `Bạn <tag> vừa tham gia máy chủ.`',
            inline: false,
          },
          {
            name: 'VÍ DỤ',
            value:
              `• \`${prefix}greet hello #chao-mung Bạn <tag> vừa tham gia máy chủ.\`\n` +
              `• \`${prefix}greet goodbye #tam-biet <tag> vừa rời khỏi máy chủ\``,
            inline: false,
          },
        ],
      });

      await message.reply({ embeds: [embed] });
    } catch (error) {
      console.error('❌ Lỗi lệnh greethelp:', error);
      const e = createErrorEmbed({
        title: 'KHÔNG THỂ TẢI HƯỚNG DẪN',
        description:
          'Đã xảy ra lỗi khi hiển thị hướng dẫn. Vui lòng thử lại sau.',
      });
      await message.reply({ embeds: [e] });
    }
  },
};
