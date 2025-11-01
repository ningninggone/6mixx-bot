import { hasAdministratorPermission } from '../../utils/checkPermissions.js';
import {
  createErrorEmbed,
  createSuccessEmbed,
  createWarningEmbed,
} from '../../utils/createEmbed.js';
import { ADMIN_MESSAGES } from '../../messages/admin.js';

export default {
  name: 'ping',
  description: 'Kiểm tra độ trễ của bot',

  async execute(message, args, client) {
    try {
      // Kiểm tra quyền Quản trị viên
      if (!hasAdministratorPermission(message.member)) {
        const embed = createErrorEmbed({
          title: ADMIN_MESSAGES.PERMISSIONS.ADMINISTRATOR.TITLE,
          description: ADMIN_MESSAGES.PERMISSIONS.ADMINISTRATOR.DESCRIPTION,
        });
        return message.reply({ embeds: [embed] });
      }

      // Tạo embed ban đầu để hiển thị đang kiểm tra
      const checkingEmbed = createWarningEmbed({
        title: ADMIN_MESSAGES.PING.CHECKING.TITLE,
        description: ADMIN_MESSAGES.PING.CHECKING.DESCRIPTION,
      });

      // Gửi tin nhắn để tính latency
      const sent = await message.reply({ embeds: [checkingEmbed] });

      // Tính độ trễ tin nhắn và API
      const messageLatency = sent.createdTimestamp - message.createdTimestamp;
      const apiLatency = Math.round(client.ws.ping);

      // Tạo embed kết quả với createSuccessEmbed
      const resultEmbed = createSuccessEmbed({
        title: ADMIN_MESSAGES.PING.RESULT.TITLE,
        description: ADMIN_MESSAGES.PING.RESULT.DESCRIPTION,
        fields: [
          {
            name: ADMIN_MESSAGES.PING.RESULT.MESSAGE_LATENCY,
            value: `\`${messageLatency}ms\``,
            inline: true,
          },
          {
            name: ADMIN_MESSAGES.PING.RESULT.API_LATENCY,
            value: `\`${apiLatency}ms\``,
            inline: true,
          },
        ],
      });

      // Cập nhật tin nhắn với embed kết quả
      await sent.edit({ embeds: [resultEmbed] });
    } catch (error) {
      console.error('Lỗi lệnh ping:', error);
      const errorEmbed = createErrorEmbed({
        title: ADMIN_MESSAGES.SYSTEM.ERROR.TITLE,
        description: ADMIN_MESSAGES.SYSTEM.ERROR.DESCRIPTION,
      });
      await message.reply({ embeds: [errorEmbed] });
    }
  },
};
