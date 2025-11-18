// External dependencies
import { hasManageMessagesPermission } from '../../../utils/checkPermissions.js';
import { createErrorEmbed, createSuccessEmbed } from '../../../utils/createEmbed.js';
import { logger } from '../../../utils/logger.js';

// Feature imports
import { pinService } from '../services/index.js';
import { PIN_MESSAGES } from '../utils/messages.js';
import { TIMING } from '../utils/constants.js';

export default {
  name: 'pinstop',
  description: 'Tạm dừng cập nhật ghim tự động cho kênh hiện tại',

  async execute(message) {
    try {
      // Validation: Check Manage Messages permission
      if (!hasManageMessagesPermission(message.member)) {
        return message.reply({
          embeds: [
            createErrorEmbed({
              title: PIN_MESSAGES.PERMISSIONS.NO_PERMISSION.TITLE,
              description: PIN_MESSAGES.PERMISSIONS.NO_PERMISSION.DESCRIPTION('Quản Lý Tin Nhắn')
            })
          ]
        });
      }

      const guildId = message.guild.id;
      const channelId = message.channel.id;

      // Call service
      const result = await pinService.stopPin(guildId, channelId);

      // Handle result
      if (!result.success) {
        const errorMsg = PIN_MESSAGES.ERRORS[result.error] || PIN_MESSAGES.ERRORS.SYSTEM_ERROR;
        return message.reply({
          embeds: [
            createErrorEmbed({
              title: errorMsg.TITLE,
              description: errorMsg.DESCRIPTION
            })
          ]
        });
      }

      // Send success response
      const reply = await message.reply({
        embeds: [
          createSuccessEmbed({
            title: PIN_MESSAGES.SUCCESS.STOPPED.TITLE,
            description: PIN_MESSAGES.SUCCESS.STOPPED.DESCRIPTION
          })
        ]
      });

      // Delete feedback messages
      setTimeout(() => {
        reply.delete().catch(() => {});
        message.delete().catch(() => {});
      }, TIMING.COMMAND_FEEDBACK_DELETE);
    } catch (error) {
      logger.error('[PINSTOP] Command error', error, {
        module: 'PinStopCommand',
        function: 'execute',
        user: message.author?.id
      });
      await message.reply({
        embeds: [
          createErrorEmbed({
            title: PIN_MESSAGES.ERRORS.SYSTEM_ERROR.TITLE,
            description: PIN_MESSAGES.ERRORS.SYSTEM_ERROR.DESCRIPTION
          })
        ]
      });
    }
  }
};

