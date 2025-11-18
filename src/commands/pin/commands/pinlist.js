// External dependencies
import { hasManageMessagesPermission } from '../../../utils/checkPermissions.js';
import { createErrorEmbed, createInfoEmbed } from '../../../utils/createEmbed.js';
import { logger } from '../../../utils/logger.js';

// Feature imports
import { pinService } from '../services/index.js';
import { PIN_MESSAGES } from '../utils/messages.js';
import { formatContentPreview, formatPinStatus } from '../utils/helpers.js';

export default {
  name: 'pinlist',
  aliases: ['pins'],
  description: 'Hiển thị danh sách ghim tự động trong server',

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

      // Call service
      const result = await pinService.getPinList(guildId);

      // Handle result
      if (!result.success) {
        const errorMsg = PIN_MESSAGES.ERRORS[result.error] || PIN_MESSAGES.ERRORS.LOAD_FAILED;
        return message.reply({
          embeds: [
            createErrorEmbed({
              title: errorMsg.TITLE,
              description: errorMsg.DESCRIPTION
            })
          ]
        });
      }

      // No pins found
      if (result.channels.length === 0) {
        return message.reply({
          embeds: [
            createInfoEmbed({
              title: PIN_MESSAGES.INFO.LIST_TITLE,
              description: PIN_MESSAGES.INFO.NO_PINS
            })
          ]
        });
      }

      // Build fields
      const fields = result.channels.map(c => {
        const preview = formatContentPreview(c.content || '');
        const status = formatPinStatus(c.isActive);

        return {
          name: `<#${c.channelId}> • ${status}`,
          value: `\`\`\`\n${preview}\n\`\`\``,
          inline: false
        };
      });

      // Send list
      await message.reply({
        embeds: [
          createInfoEmbed({
            title: PIN_MESSAGES.INFO.LIST_TITLE,
            fields
          })
        ]
      });
    } catch (error) {
      logger.error('[PINLIST] Command error', error, {
        module: 'PinListCommand',
        function: 'execute',
        user: message.author?.id
      });
      await message.reply({
        embeds: [
          createErrorEmbed({
            title: PIN_MESSAGES.ERRORS.LOAD_FAILED.TITLE,
            description: PIN_MESSAGES.ERRORS.LOAD_FAILED.DESCRIPTION
          })
        ]
      });
    }
  }
};
