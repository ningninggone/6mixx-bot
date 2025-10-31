import { EmbedBuilder } from 'discord.js';
import { hasManageChannelsPermission } from '../../utils/checkPermissions.js';
import { createErrorEmbed } from '../../utils/createEmbed.js';

export default {
  name: 'unlock',
  description: 'Mở khóa kênh để @everyone có thể gửi tin nhắn',

  async execute(message, args) {
    try {
      // Kiểm tra quyền Manage Channels
      if (!hasManageChannelsPermission(message.member)) {
        const embed = createErrorEmbed(
          'Không đủ quyền!',
          'Bạn cần quyền **Quản lý kênh** để sử dụng lệnh này.'
        );
        return message.reply({ embeds: [embed] });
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
          `Kênh ${targetChannel} đã được mở khóa bởi ${message.author}.`
        )
        .addFields({
          name: 'Lý do',
          value: reason || 'Không có lý do',
        });

      // Gửi thông báo ở kênh được mở khóa
      await targetChannel.send({ embeds: [embed] });

      // Gửi thông báo ở kênh lệnh nếu khác kênh được mở khóa
      if (message.channel.id !== targetChannel.id) {
        await message.channel.send({ embeds: [embed] });
      }

      // Xóa tin nhắn lệnh
      await message.delete().catch(() => {});
    } catch (error) {
      console.error('Lỗi lệnh unlock:', error);
      const errorEmbed = createErrorEmbed(
        'Có lỗi xảy ra!',
        'Vui lòng thử lại hoặc liên hệ Quản Trị Viên nếu lỗi vẫn tiếp tục.'
      );
      await message.reply({ embeds: [errorEmbed] });
    }
  },
};
