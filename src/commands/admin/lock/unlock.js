import { hasManageChannelsPermission } from '../../../utils/checkPermissions.js';
import {
  createErrorEmbed,
  createSuccessEmbed,
} from '../../../utils/createEmbed.js';

export default {
  name: 'unlock',
  aliases: ['mokenh', 'mo'],
  description: 'Mở khóa kênh để @everyone có thể gửi tin nhắn',

  async execute(message, args) {
    try {
      // Kiểm tra quyền Manage Channels
      if (!hasManageChannelsPermission(message.member)) {
        const embed = createErrorEmbed(
          'THIẾU QUYỀN',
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
      const successEmbed = createSuccessEmbed(
        'KÊNH ĐÃ ĐƯỢC MỞ KHÓA',
        `Kênh ${targetChannel} đã được mở khóa bởi ${message.author}.`,
        [
          {
            name: 'Lý do',
            value: reason || 'Không có lý do',
          },
        ]
      );

      // Gửi thông báo ở kênh được mở khóa
      await targetChannel.send({ embeds: [successEmbed] });

      // Gửi thông báo ở kênh lệnh nếu khác kênh được mở khóa
      if (message.channel.id !== targetChannel.id) {
        await message.channel.send({ embeds: [successEmbed] });
      }

      // Xóa tin nhắn lệnh
      await message.delete().catch(() => {});
    } catch (error) {
      console.error('Lỗi lệnh unlock:', error);
      const errorEmbed = createErrorEmbed(
        'LỖI HỆ THỐNG',
        'Đã xảy ra lỗi không mong muốn khi xử lý lệnh.\n\nVui lòng thử lại hoặc liên hệ **Quản trị viên** để được hỗ trợ.'
      );
      await message.reply({ embeds: [errorEmbed] });
    }
  },
};
