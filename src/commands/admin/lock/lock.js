import { hasManageChannelsPermission } from '../../../utils/checkPermissions.js';
import { createErrorEmbed, createSuccessEmbed } from '../../../utils/createEmbed.js';
import { MESSAGES } from '../../../commands/admin/utils/messages.js';
import { logger } from '../../../utils/logger.js';

export default {
  name: 'lock',
  aliases: ['khoakenh', 'khoa'],
  description: 'Khóa kênh để ngăn @everyone gửi tin nhắn',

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

      // Khóa kênh bằng cách chặn SendMessages
      await targetChannel.permissionOverwrites.edit(message.guild.roles.everyone, {
        SendMessages: false
      });

      const successEmbed = createSuccessEmbed({
        title: MESSAGES.LOCK.SUCCESS.TITLE,
        description: MESSAGES.LOCK.SUCCESS.DESCRIPTION(`<#${targetChannel.id}>`),
        fields: [
          {
            name: MESSAGES.LOCK.SUCCESS.REASON_FIELD,
            value: reason || 'Không có lý do'
          }
        ]
      });
      await targetChannel.send({
        embeds: [successEmbed]
      });

      // Gửi thông báo ở kênh lệnh nếu khác kênh bị khóa
      if (message.channel.id !== targetChannel.id) {
        await message.channel.send({ embeds: [successEmbed] });
      }

      // Xóa tin nhắn lệnh
      await message.delete().catch(() => {});
    } catch (error) {
      logger.error('Lỗi lệnh lock', error, {
        module: 'LockCommand',
        function: 'execute',
        user: message.author?.id
      });
      await message.reply({
        embeds: [
          createErrorEmbed({
            title: MESSAGES.LOCK.EXECUTION_ERROR.TITLE,
            description: MESSAGES.LOCK.EXECUTION_ERROR.DESCRIPTION
          })
        ]
      });
    }
  }
};
