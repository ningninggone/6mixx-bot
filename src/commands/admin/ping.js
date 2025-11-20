import { hasAdministratorPermission } from '../../utils/checkPermissions.js';
import {
  createErrorEmbed,
  createSuccessEmbed,
  createWarningEmbed
} from '../../utils/createEmbed.js';
import { MESSAGES } from './utils/messages.js';
import { logger } from '../../utils/logger.js';

export default {
  name: 'ping',
  description: 'Kiểm tra độ trễ của bot',

  async execute(message, args, client) {
    try {
      // Kiểm tra quyền Quản trị viên
      if (!hasAdministratorPermission(message.member)) {
        return message.reply({
          embeds: [
            createErrorEmbed({
              title: MESSAGES.PERMISSIONS.NO_PERMISSION.title,
              description: MESSAGES.PERMISSIONS.NO_PERMISSION.description('Quản Trị')
            })
          ]
        });
      }

      // Tạo embed ban đầu để hiển thị đang kiểm tra
      const checkingEmbed = createWarningEmbed({
        title: MESSAGES.PING.CHECKING.title,
        description: MESSAGES.PING.CHECKING.description
      });

      // Gửi tin nhắn để tính latency
      const sent = await message.reply({ embeds: [checkingEmbed] });

      // Tính độ trễ tin nhắn và API
      const messageLatency = sent.createdTimestamp - message.createdTimestamp;
      const apiLatency = Math.round(client.ws.ping);

      // Tạo embed kết quả với createSuccessEmbed
      const resultEmbed = createSuccessEmbed({
        title: MESSAGES.PING.RESULT.title,
        description: MESSAGES.PING.RESULT.description,
        fields: [
          {
            name: MESSAGES.PING.RESULT.MESSAGE_LATENCY,
            value: `\`${messageLatency}ms\``,
            inline: true
          },
          {
            name: MESSAGES.PING.RESULT.API_LATENCY,
            value: `\`${apiLatency}ms\``,
            inline: true
          }
        ]
      });

      // Cập nhật tin nhắn với embed kết quả
      await sent.edit({ embeds: [resultEmbed] });
    } catch (error) {
      logger.error('Lỗi lệnh ping', error, {
        module: 'PingCommand',
        function: 'execute',
        user: message.author?.id
      });
      const errorEmbed = createErrorEmbed({
        title: MESSAGES.SYSTEM.ERROR.title,
        description: MESSAGES.SYSTEM.ERROR.description
      });
      await message.reply({ embeds: [errorEmbed] });
    }
  }
};
