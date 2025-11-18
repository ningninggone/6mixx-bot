import { hasManageChannelsPermission } from '../../../utils/checkPermissions.js';
import { createErrorEmbed, createSuccessEmbed } from '../../../utils/createEmbed.js';
import { MESSAGES } from '../../../commands/admin/utils/messages.js';
import { logger } from '../../../utils/logger.js';

export default {
  name: 'unlock',
  aliases: ['mokenh', 'mo'],
  description: 'Mở khóa kênh để @everyone có thể gửi tin nhắn',

  async execute(message, args) {
    try {
      // Kiểm tra quyền Manage Channels
      if (!hasManageChannelsPermission(message.member)) {
        return message.reply({
          embeds: [
            createErrorEmbed({
              title: MESSAGES.PERMISSIONS.NO_PERMISSION.TITLE,
              description: MESSAGES.PERMISSIONS.NO_PERMISSION.DESCRIPTION('Quản Lý Kênh')
            })
          ]
        });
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
      await targetChannel.permissionOverwrites.edit(message.guild.roles.everyone, {
        SendMessages: true
      });

      // Tạo embed thông báo
      const successEmbed = createSuccessEmbed({
        title: MESSAGES.UNLOCK.SUCCESS.TITLE,
        description: MESSAGES.UNLOCK.SUCCESS.DESCRIPTION(`<#${targetChannel.id}>`),
        fields: [
          {
            name: MESSAGES.UNLOCK.SUCCESS.REASON_FIELD,
            value: reason || 'Không có lý do'
          }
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
      logger.error('Lỗi lệnh unlock', error, {
        module: 'UnlockCommand',
        function: 'execute',
        user: message.author?.id
      });
      const errorEmbed = createErrorEmbed({
        title: MESSAGES.UNLOCK.EXECUTION_ERROR.TITLE,
        description: MESSAGES.UNLOCK.EXECUTION_ERROR.DESCRIPTION
      });
      await message.reply({ embeds: [errorEmbed] });
    }
  }
};
