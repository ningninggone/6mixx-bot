/**
 * whhelp - Webhook Help Command
 * Displays comprehensive guide for webhook system
 */

import { createErrorEmbed, createInfoEmbed } from '../../../utils/createEmbed.js';
import { hasManageWebhooksPermission } from '../../../utils/checkPermissions.js';
import { logger } from '../../../utils/logger.js';
import { MESSAGES as MESSAGES } from '../utils/messages.js';

export default {
  name: 'whhelp',
  aliases: ['whh'],
  description: 'Hiển thị hướng dẫn đầy đủ về hệ thống webhook',

  async execute(message) {
    try {
      // Validation: Check Manage Webhooks permission
      if (!hasManageWebhooksPermission(message.member)) {
        return message.reply({
          embeds: [
            createErrorEmbed({
              title: MESSAGES.PERMISSIONS.NO_PERMISSION.TITLE,
              description: MESSAGES.PERMISSIONS.NO_PERMISSION.DESCRIPTION('Quản Lý Webhook')
            })
          ]
        });
      }

      const embed = createInfoEmbed({
        title: MESSAGES.HELP.MAIN_TITLE,
        fields: [
          {
            name: MESSAGES.HELP.SECTIONS.HELP_COMMANDS.NAME,
            value: MESSAGES.HELP.SECTIONS.HELP_COMMANDS.VALUE(),
            inline: false
          },
          {
            name: MESSAGES.HELP.SECTIONS.RULES.NAME,
            value: MESSAGES.HELP.SECTIONS.RULES.VALUE,
            inline: false
          }
        ]
      });

      await message.reply({ embeds: [embed] });

      // Log
      logger.info('📖 [whhelp] Help displayed', {
        module: 'WhHelpCommand',
        function: 'execute',
        user: message.author?.id
      });
    } catch (error) {
      logger.error('❌ [whhelp] Unexpected error', error, {
        module: 'WhHelpCommand',
        function: 'execute',
        user: message.author?.id
      });
      const errorEmbed = createErrorEmbed(MESSAGES.ERRORS.CANNOT_LOAD_LIST);
      await message.reply({ embeds: [errorEmbed] }).catch(() => {});
    }
  }
};
