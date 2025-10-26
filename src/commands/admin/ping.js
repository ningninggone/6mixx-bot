import { EmbedBuilder } from 'discord.js';
import { isAdministrator } from '../../utils/checkPermissions.js';

export default {
  name: 'ping',
  description: 'Kiểm tra độ trễ của bot',

  async execute(message, args, client) {
    try {
      if (!isAdministrator(message)) {
        return message.reply('Bạn không có quyền sử dụng lệnh này!');
      }

      const sent = await message.reply('Đang kiểm tra...');

      const latency = sent.createdTimestamp - message.createdTimestamp;
      const apiLatency = Math.round(client.ws.ping);

      const embed = new EmbedBuilder()
        .setColor('#00FF99')
        .addFields(
          {
            name: 'Độ trễ tin nhắn',
            value: `\`${latency}ms\``,
            inline: true,
          },
          { name: 'Độ trễ API', value: `\`${apiLatency}ms\``, inline: true }
        )
        .setFooter({
          text: `Yêu cầu bởi ${message.author.tag}`,
          iconURL: message.author.displayAvatarURL(),
        })
        .setTimestamp();

      await sent.edit({ content: null, embeds: [embed] });
    } catch (error) {
      console.error('Lỗi lệnh ping:', error);
      await message.reply('❌ Có lỗi xảy ra khi ping!');
    }
  },
};
