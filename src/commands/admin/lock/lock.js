import { hasManageChannelsPermission } from '../../../utils/checkPermissions.js';
import {
  createErrorEmbed,
  createSuccessEmbed,
} from '../../../utils/createEmbed.js';
import { ADMIN_MESSAGES } from '../../../messages/admin.js';

export default {
  name: 'lock',
  aliases: ['khoakenh', 'khoa'],
  description: 'Khóa kênh để ngăn @everyone gửi tin nhắn',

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

      // Khóa kênh bằng cách chặn SendMessages
      await targetChannel.permissionOverwrites.edit(
        message.guild.roles.everyone,
        {
          SendMessages: false,
        }
      );

      const successEmbed = createSuccessEmbed({
        title: ADMIN_MESSAGES.LOCK.SUCCESS.TITLE,
        description: ADMIN_MESSAGES.LOCK.SUCCESS.DESCRIPTION(`<#${targetChannel.id}>`),
        fields: [
          {
            name: ADMIN_MESSAGES.LOCK.SUCCESS.REASON_FIELD,
            value: reason || 'Không có lý do',
          },
        ]
      });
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
          createErrorEmbed({
            title: ADMIN_MESSAGES.SYSTEM.ERROR.TITLE,
            description: ADMIN_MESSAGES.SYSTEM.ERROR.DESCRIPTION
          }),
        ],
      });
    }
  },
};
