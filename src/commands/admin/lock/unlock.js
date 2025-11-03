import { hasManageChannelsPermission } from '../../../utils/checkPermissions.js';
import {
  createErrorEmbed,
  createSuccessEmbed,
} from '../../../utils/createEmbed.js';
import { ADMIN_MESSAGES } from '../../../messages/admin.js';

export default {
  name: 'unlock',
  aliases: ['mokenh', 'mo'],
  description: 'Mở khóa kênh để @everyone có thể gửi tin nhắn',

  async execute(message, args) {
    try {
      // Kiểm tra quyền Manage Channels
      if (!hasManageChannelsPermission(message.member)) {
        const embed = createErrorEmbed({
          title: 'THIẾU QUYỀN',
          description: 'Bạn cần quyền **Quản lý kênh** để sử dụng lệnh này.'
        });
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
      const successEmbed = createSuccessEmbed({
        title: ADMIN_MESSAGES.UNLOCK.SUCCESS.TITLE,
        description: ADMIN_MESSAGES.UNLOCK.SUCCESS.DESCRIPTION(`<#${targetChannel.id}>`),
        fields: [
          {
            name: ADMIN_MESSAGES.UNLOCK.SUCCESS.REASON_FIELD,
            value: reason || 'Không có lý do',
          },
        ]
      });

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
      const errorEmbed = createErrorEmbed({
        title: ADMIN_MESSAGES.SYSTEM.ERROR.TITLE,
        description: ADMIN_MESSAGES.SYSTEM.ERROR.DESCRIPTION
      });
      await message.reply({ embeds: [errorEmbed] });
    }
  },
};
