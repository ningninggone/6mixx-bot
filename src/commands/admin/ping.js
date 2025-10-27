import { EmbedBuilder } from 'discord.js';
import { isAdministrator } from '../../utils/checkPermissions.js';

export default {
  name: 'ping',
  description: 'Kiểm tra độ trễ của bot',

  async execute(message, args, client) {
    try {
      // Kiểm tra quyền Administrator
      if (!isAdministrator(message)) {
        return message.reply('Bạn không có quyền sử dụng lệnh này!');
      }

      // Gửi tin nhắn để tính latency
      const sent = await message.reply('Đang kiểm tra...');

      // Tính độ trễ tin nhắn và API
      const messageLatency = sent.createdTimestamp - message.createdTimestamp;
      const apiLatency = Math.round(client.ws.ping);

      // Tạo embed kết quả
      const embed = new EmbedBuilder()
        .setColor('#00FF99')
        .addFields(
          {
            name: 'Độ trễ tin nhắn',
            value: `\`${messageLatency}ms\``,
            inline: true,
          },
          {
            name: 'Độ trễ API',
            value: `\`${apiLatency}ms\``,
            inline: true,
          }
        )
        .setFooter({
          text: `Yêu cầu bởi ${message.author.tag}`,
          iconURL: message.author.displayAvatarURL(),
        })
        .setTimestamp();

      // Cập nhật tin nhắn với embed
      await sent.edit({ content: null, embeds: [embed] });
    } catch (error) {
      console.error('Lỗi lệnh ping:', error);
      await message.reply('Có lỗi xảy ra khi kiểm tra ping!');
    }
  },
};
