// External dependencies
import { hasManageMessagesPermission } from '../../../utils/checkPermissions.js';
import {
  createErrorEmbed,
  createInfoEmbed,
  createSuccessEmbed
} from '../../../utils/createEmbed.js';
import { logger } from '../../../utils/logger.js';

// Feature imports
import { pinService } from '../services/index.js';
import { PIN_MESSAGES } from '../utils/messages.js';
import { TIMING } from '../utils/constants.js';

export default {
  name: 'pincancel',
  aliases: [],
  description: 'Xóa toàn bộ cấu hình ghim tự động trong máy chủ',

  async execute(message) {
    try {
      // Validation: Check Manage Messages permission
      if (!hasManageMessagesPermission(message.member)) {
        return message.reply({
          embeds: [
            createErrorEmbed({
              title: PIN_MESSAGES.PERMISSIONS.NO_PERMISSION.title,
              description: PIN_MESSAGES.PERMISSIONS.NO_PERMISSION.description('Quản Lý Tin Nhắn')
            })
          ]
        });
      }

      const guildId = message.guild.id;

      // Call service
      const result = await pinService.clearAllPins(guildId);

      // Handle result
      if (!result.success) {
        // No pins to clear
        if (result.error === 'NOT_FOUND') {
          return message.reply({
            embeds: [
              createInfoEmbed({
                title: PIN_MESSAGES.WARNINGS.NO_PINS_TO_CLEAR.title,
                description: PIN_MESSAGES.WARNINGS.NO_PINS_TO_CLEAR.description
              })
            ]
          });
        }

        // Other errors
        const errorMsg = PIN_MESSAGES.ERRORS[result.error] || PIN_MESSAGES.ERRORS.SYSTEM_ERROR;
        return message.reply({
          embeds: [
            createErrorEmbed({
              title: errorMsg.title,
              description: errorMsg.description
            })
          ]
        });
      }

      // Try to delete pin messages
      if (result.entries?.length > 0) {
        for (const entry of result.entries) {
          const channelId = entry.channelId;
          const lastMessageId = entry.lastMessageId;

          if (!channelId || !lastMessageId) continue;

          try {
            const channel = await message.client.channels.fetch(channelId).catch(() => null);
            if (!channel || !channel.isTextBased()) continue;
            await channel.messages.delete(lastMessageId).catch(() => {});
          } catch {
            // ignore per-channel errors
          }
        }
      }

      // Send success response
      const reply = await message.reply({
        embeds: [
          createSuccessEmbed({
            title: PIN_MESSAGES.SUCCESS.CLEARED_ALL.title,
            description: PIN_MESSAGES.SUCCESS.CLEARED_ALL.description,
            fields: [
              {
                name: 'Số ghim đã xóa',
                value: String(result.count || 0),
                inline: true
              }
            ]
          })
        ]
      });

      // Delete feedback messages
      setTimeout(() => {
        reply.delete().catch(() => {});
        message.delete().catch(() => {});
      }, TIMING.COMMAND_FEEDBACK_DELETE);
    } catch (error) {
      logger.error('[PINCANCEL] Command error', error, {
        module: 'PinCancelCommand',
        function: 'execute',
        user: message.author?.id
      });
      await message.reply({
        embeds: [
          createErrorEmbed({
            title: PIN_MESSAGES.ERRORS.SYSTEM_ERROR.title,
            description: PIN_MESSAGES.ERRORS.SYSTEM_ERROR.description
          })
        ]
      });
    }
  }
};
