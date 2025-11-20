/**
 * Stat Help Command
 * Display help information for stat system
 */

// External dependencies
import { createErrorEmbed, createInfoEmbed } from '../../../utils/createEmbed.js';
import { logger } from '../../../utils/logger.js';

// Feature imports
import { STAT_MESSAGES } from '../utils/messages.js';
import {
  filterCommandsByPermission,
  getAdminCommands
} from '../../../utils/helpPermissionHelper.js';

export default {
  name: 'stathelp',
  aliases: ['sh'],
  description: 'Hiển thị danh sách lệnh của hệ thống thống kê',

  async execute(message) {
    try {
      // Define all commands in stat module
      const allCommands = ['statsetup', 'stat'];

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
          name: STAT_MESSAGES.HELP.SECTIONS.ADMIN_COMMANDS.NAME,
          value: STAT_MESSAGES.HELP.SECTIONS.ADMIN_COMMANDS.VALUE(allowedAdminCommands),
          inline: false
        });
      }

      // Add RULES field
      fields.push({
        name: STAT_MESSAGES.HELP.SECTIONS.RULES.NAME,
        value: STAT_MESSAGES.HELP.SECTIONS.RULES.VALUE,
        inline: false
      });

      const embed = createInfoEmbed({
        title: STAT_MESSAGES.HELP.MAIN_TITLE,
        fields
      });

      await message.reply({ embeds: [embed] });
    } catch (error) {
      logger.error('[STATHELP] Command error', error, {
        module: 'StatHelpCommand',
        function: 'execute',
        user: message.author?.id
      });
      const errorEmbed = createErrorEmbed({
        title: STAT_MESSAGES.ERRORS.SYSTEM_ERROR.title,
        description: STAT_MESSAGES.ERRORS.SYSTEM_ERROR.description
      });
      await message.reply({ embeds: [errorEmbed] });
    }
  }
};
