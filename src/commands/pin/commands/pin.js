// External dependencies
import { hasManageMessagesPermission } from '../../../utils/checkPermissions.js';
import { createErrorEmbed, createSuccessEmbed } from '../../../utils/createEmbed.js';
import { logger } from '../../../utils/logger.js';

// Feature imports
import { pinService } from '../services/index.js';
import { PIN_MESSAGES } from '../utils/messages.js';
import { TIMING } from '../utils/constants.js';

export default {
  name: 'pin',
  description: 'Ghim tự động 1 tin nhắn cho kênh hiện tại',

  async execute(message, args, client) {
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

      // Validation: Check content argument
      const content = args?.length ? args.join(' ').trim() : '';
      if (!content) {
        return message.reply({
          embeds: [
            createErrorEmbed({
              title: PIN_MESSAGES.ERRORS.MISSING_CONTENT.TITLE,
              description: PIN_MESSAGES.ERRORS.MISSING_CONTENT.DESCRIPTION
            })
          ]
        });
      }

      const guildId = message.guild.id;
      const channelId = message.channel.id;

      // Call service
      const result = await pinService.createOrUpdatePin(
        guildId,
        channelId,
        content,
        message.channel,
        client.user
      );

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

      // Send pin message immediately
      const sent = await message.channel.send(`Tin nhắn được ghim:\n${content}`).catch(() => null);

      if (sent?.id) {
        await pinService.updateLastMessageId(guildId, channelId, sent.id);
      }

      // Send success response
      const successMsg = result.created
        ? PIN_MESSAGES.SUCCESS.PIN_SET
        : PIN_MESSAGES.SUCCESS.PIN_UPDATED;

      const reply = await message.reply({
        embeds: [
          createSuccessEmbed({
            title: successMsg.TITLE,
            description: successMsg.DESCRIPTION
          })
        ]
      });

      // Delete feedback messages
      setTimeout(() => {
        reply.delete().catch(() => {});
        message.delete().catch(() => {});
      }, TIMING.COMMAND_FEEDBACK_DELETE);
    } catch (error) {
      logger.error('[PIN] Command error', error, {
        module: 'PinCommand',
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
