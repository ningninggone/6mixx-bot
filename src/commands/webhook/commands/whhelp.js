/**
 * whhelp - Webhook Help Command
 * Displays comprehensive guide for webhook system
 */

// External dependencies
import { createErrorEmbed, createInfoEmbed } from '../../../utils/createEmbed.js';
import { logger } from '../../../utils/logger.js';

// Feature imports
import { MESSAGES as MESSAGES } from '../utils/messages.js';
import {
  filterCommandsByPermission,
  getAdminCommands
} from '../../../utils/helpPermissionHelper.js';

export default {
  name: 'whhelp',
  aliases: ['whh'],
  description: 'Hiển thị hướng dẫn đầy đủ về hệ thống webhook',

  async execute(message) {
    try {
      // Define all commands in webhook module
      const allCommands = ['whcreate', 'whsend', 'whlist', 'whremove'];

      // Get admin commands
      const adminCommands = getAdminCommands(allCommands);

      // Filter admin commands by permission
      const allowedAdminCommands = filterCommandsByPermission(
        message.member,
        adminCommands
      );

      // If user doesn't have permission for any admin command, show error
      if (allowedAdminCommands.length === 0) {
        return message.reply({
          embeds: [
            createErrorEmbed({
              title: MESSAGES.PERMISSIONS.NO_PERMISSION.TITLE,
              description: MESSAGES.PERMISSIONS.NO_PERMISSION.DESCRIPTION('Quản Lý Webhook')
            })
          ]
        });
      }

      // Build fields
      const fields = [
        {
          name: MESSAGES.HELP.SECTIONS.ADMIN_COMMANDS.NAME,
          value: MESSAGES.HELP.SECTIONS.ADMIN_COMMANDS.VALUE(allowedAdminCommands),
          inline: false
        },
        {
          name: MESSAGES.HELP.SECTIONS.RULES.NAME,
          value: MESSAGES.HELP.SECTIONS.RULES.VALUE,
          inline: false
        }
      ];

      const embed = createInfoEmbed({
        title: MESSAGES.HELP.MAIN_TITLE,
        fields
      });

      await message.reply({ embeds: [embed] });

      // Log
      logger.info('[WHHELP] Help displayed', {
        module: 'WhHelpCommand',
        function: 'execute',
        user: message.author?.id
      });
    } catch (error) {
      logger.error('[WHHELP] Command error', error, {
        module: 'WhHelpCommand',
        function: 'execute',
        user: message.author?.id
      });
      const errorEmbed = createErrorEmbed({
        title: MESSAGES.ERRORS.CANNOT_LOAD_LIST.TITLE,
        description: MESSAGES.ERRORS.CANNOT_LOAD_LIST.DESCRIPTION
      });
      await message.reply({ embeds: [errorEmbed] }).catch(() => {});
    }
  }
};
