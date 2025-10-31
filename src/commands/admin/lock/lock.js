import { hasManageChannelsPermission } from '../../../utils/checkPermissions.js';
import {
  createErrorEmbed,
  createSuccessEmbed,
} from '../../../utils/createEmbed.js';

export default {
  name: 'lock',
  aliases: ['khoakenh', 'khoa'],
  description: 'Khóa kênh để ngăn @everyone gửi tin nhắn',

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

      // Khóa kênh bằng cách chặn SendMessages
      await targetChannel.permissionOverwrites.edit(
        message.guild.roles.everyone,
        {
          SendMessages: false,
        }
      );

      const successEmbed = createSuccessEmbed(
        'KÊNH ĐÃ BỊ KHÓA',
        `Kênh ${targetChannel} đã bị khóa bởi ${message.author}.`,
        [
          {
            name: 'Lý do',
            value: reason || 'Không có lý do',
          },
        ]
      );
      await targetChannel.send({
        embeds: [successEmbed],
      });

      // Gửi thông báo ở kênh lệnh nếu khác kênh bị khóa
      if (message.channel.id !== targetChannel.id) {
        await message.channel.send({ embeds: [successEmbed] });
      }

      // Xóa tin nhắn lệnh
      await message.delete().catch(() => {});
    } catch (error) {
      console.error('Lỗi lệnh lock:', error);
      await message.reply({
        embeds: [
          createErrorEmbed(
            'LỖI HỆ THỐNG',
            'Đã xảy ra lỗi không mong muốn khi xử lý lệnh.\n\nVui lòng thử lại hoặc liên hệ **Quản trị viên** để được hỗ trợ.'
          ),
        ],
      });
    }
  },
};
