// External dependencies
import { hasManageMessagesPermission } from '../../../utils/checkPermissions.js';
import { createErrorEmbed, createSuccessEmbed } from '../../../utils/createEmbed.js';
import { logger } from '../../../utils/logger.js';

// Feature imports
import { pinService } from '../services/index.js';
import { PIN_MESSAGES } from '../utils/messages.js';
import { TIMING } from '../utils/constants.js';

export default {
  name: 'unpin',
  description: 'Xóa ghim tự động của kênh hiện tại',

  async execute(message, args, client) {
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
      const channelId = message.channel.id;

      // Call service
      const result = await pinService.removePin(guildId, channelId, message.channel, client.user);

      // Handle result
      if (!result.success) {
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

      // Try to delete the pin message
      if (result.entry?.lastMessageId) {
        await message.channel.messages.delete(result.entry.lastMessageId).catch(() => {});
      }

      // Send success response
      const reply = await message.reply({
        embeds: [
          createSuccessEmbed({
            title: PIN_MESSAGES.SUCCESS.UNPINNED.title,
            description: PIN_MESSAGES.SUCCESS.UNPINNED.description
          })
        ]
      });

      // Delete feedback messages
      setTimeout(() => {
        reply.delete().catch(() => {});
        message.delete().catch(() => {});
      }, TIMING.COMMAND_FEEDBACK_DELETE);
    } catch (error) {
      logger.error('[UNPIN] Command error', error, {
        module: 'UnpinCommand',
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
