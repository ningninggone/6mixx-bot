import { EmbedBuilder } from 'discord.js';
import { hasAdministratorPermission } from '../../utils/checkPermissions.js';
import {
  createErrorEmbed,
  createWarningEmbed,
} from '../../utils/createEmbed.js';

export default {
  name: 'ping',
  description: 'Kiểm tra độ trễ của bot',

  async execute(message, args, client) {
    try {
      // Kiểm tra quyền Quản trị viên
      if (!hasAdministratorPermission(message.member)) {
        const embed = createErrorEmbed(
          'Không đủ quyền!',
          'Bạn cần quyền Quản trị viên để sử dụng lệnh này.'
        );
        return message.reply({ embeds: [embed] });
      }

      // Tạo embed ban đầu để hiển thị đang kiểm tra
      const checkingEmbed = createWarningEmbed(
        'Đang kiểm tra...',
        'Vui lòng đợi trong giây lát.'
      );

      // Gửi tin nhắn để tính latency
      const sent = await message.reply({ embeds: [checkingEmbed] });

      // Tính độ trễ tin nhắn và API
      const messageLatency = sent.createdTimestamp - message.createdTimestamp;
      const apiLatency = Math.round(client.ws.ping);

      // Tạo embed kết quả
      const resultEmbed = new EmbedBuilder()
        .setColor('#00FF99')
        .setTitle('Kết quả kiểm tra')
        .setDescription('Kết quả kiểm tra độ trễ của bot.')
        .addFields([
          {
            name: 'Độ trễ tin nhắn',
            value: `\`${messageLatency}ms\``,
            inline: true,
          },
          {
            name: 'Độ trễ API',
            value: `\`${apiLatency}ms\``,
            inline: true,
          },
        ]);

      // Cập nhật tin nhắn với embed kết quả
      await sent.edit({ embeds: [resultEmbed] });
    } catch (error) {
      console.error('Lỗi lệnh ping:', error);
      const errorEmbed = createErrorEmbed(
        'Có lỗi xảy ra!',
        'Vui lòng thử lại hoặc liên hệ Quản trị viên nếu lỗi vẫn tiếp tục.'
      );
      await message.reply({ embeds: [errorEmbed] });
    }
  },
};
