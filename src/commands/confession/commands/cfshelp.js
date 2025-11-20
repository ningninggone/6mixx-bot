/**
 * cfshelp - Show confession system help
 */

// External dependencies
import { createErrorEmbed, createInfoEmbed } from '../../../utils/createEmbed.js';
import { logger } from '../../../utils/logger.js';

// Feature imports
import { MESSAGES } from '../utils/messages.js';
import {
  filterCommandsByPermission,
  getAdminCommands
} from '../../../utils/helpPermissionHelper.js';

export default {
  name: 'cfshelp',
  aliases: ['cfsh'],
  description: 'Hiển thị danh sách lệnh của hệ thống confession',

  async execute(message) {
    try {
      // Define all commands in confession module
      const allCommands = ['cfssetup', 'cfslist', 'cfsinfo'];

      // Get admin commands
      const adminCommands = getAdminCommands(allCommands);

      // Filter admin commands by permission
      const allowedAdminCommands = filterCommandsByPermission(
        message.member,
        adminCommands
      );

      // Build fields
      const fields = [];

      // Add ADMIN_COMMANDS field if user has permission for at least one admin command
      if (allowedAdminCommands.length > 0) {
        fields.push({
          name: MESSAGES.HELP.SECTIONS.ADMIN_COMMANDS.NAME,
          value: MESSAGES.HELP.SECTIONS.ADMIN_COMMANDS.VALUE(allowedAdminCommands),
          inline: false
        });
      }

      // Add RULES field
      fields.push({
        name: MESSAGES.HELP.SECTIONS.RULES.NAME,
        value: MESSAGES.HELP.SECTIONS.RULES.VALUE,
        inline: false
      });

      const embed = createInfoEmbed({
        title: MESSAGES.HELP.MAIN_TITLE,
        fields
      });

      await message.reply({ embeds: [embed] });
    } catch (error) {
      logger.error('[CFSHELP] Command error', error, {
        module: 'CfsHelpCommand',
        function: 'execute',
        user: message.author?.id
      });
      const errorEmbed = createErrorEmbed({
        title: MESSAGES.ERRORS.SYSTEM_ERROR.TITLE,
        description: MESSAGES.ERRORS.SYSTEM_ERROR.DESCRIPTION
      });
      await message.reply({ embeds: [errorEmbed] }).catch(() => {});
    }
  }
};
