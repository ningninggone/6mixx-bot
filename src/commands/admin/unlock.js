import { EmbedBuilder } from 'discord.js';
import { isChannelsManager } from '../../utils/checkPermissions.js';

export default {
  name: 'unlock',
  description: 'Mở khóa kênh để @everyone có thể gửi tin nhắn',

  async execute(message, args) {
    try {
      // Kiểm tra quyền Manage Channels
      if (!isChannelsManager(message)) {
        return message.reply('Bạn không có quyền sử dụng lệnh này!');
      }

      let targetChannel = message.channel;
      let reason = '';

      // Parse channel mention và lý do
      if (message.mentions.channels.size > 0) {
        targetChannel = message.mentions.channels.first();
        reason = args.slice(1).join(' ');
      } else {
        reason = args.join(' ');
      }

      // Mở khóa kênh bằng cách cho phép SendMessages
      await targetChannel.permissionOverwrites.edit(
        message.guild.roles.everyone,
        {
          SendMessages: true,
        }
      );

      // Tạo embed thông báo
      const embed = new EmbedBuilder()
        .setColor('#00FF00')
        .setTitle('Kênh đã được mở khóa')
        .setDescription(
          `Kênh ${targetChannel} đã được mở khóa bởi ${message.author}`
        )
        .addFields({
          name: 'Lý do',
          value: reason || 'Không có lý do',
        })
        .setFooter({
          text: `Yêu cầu bởi ${message.author.tag}`,
          iconURL: message.author.displayAvatarURL(),
        })
        .setTimestamp();

      // Gửi thông báo ở kênh được mở khóa
      await targetChannel.send({ embeds: [embed] });

      // Gửi thông báo ở kênh lệnh (nếu khác kênh được mở khóa)
      if (message.channel.id !== targetChannel.id) {
        await message.channel.send({ embeds: [embed] });
      }

      // Xóa tin nhắn lệnh
      await message.delete().catch(() => {});
    } catch (error) {
      console.error('Lỗi lệnh unlock:', error);
      await message.reply('Có lỗi xảy ra khi mở khóa kênh!');
    }
  },
};
