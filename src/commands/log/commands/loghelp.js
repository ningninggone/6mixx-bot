// External dependencies
import { createErrorEmbed, createInfoEmbed } from '../../../utils/createEmbed.js';
import { logger } from '../../../utils/logger.js';

// Feature imports
import { LOG_MESSAGES } from '../utils/messages.js';
import {
  filterCommandsByPermission,
  getAdminCommands
} from '../../../utils/helpPermissionHelper.js';

export default {
  name: 'loghelp',
  aliases: ['lh'],
  description: 'Hiển thị hướng dẫn thiết lập hệ thống log',

  async execute(message) {
    try {
      const prefix = process.env.DEFAULT_PREFIX ?? '.';

      // Define all commands in log module
      const allCommands = ['log', 'loglist'];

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
          name: LOG_MESSAGES.HELP.SECTIONS.ADMIN_COMMANDS.NAME,
          value: LOG_MESSAGES.HELP.SECTIONS.ADMIN_COMMANDS.VALUE(allowedAdminCommands),
          inline: false
        });
      }

      // Add RULES field
      fields.push({
        name: LOG_MESSAGES.HELP.SECTIONS.RULES.NAME,
        value: LOG_MESSAGES.HELP.SECTIONS.RULES.VALUE(prefix),
        inline: false
      });

      const embed = createInfoEmbed({
        title: LOG_MESSAGES.HELP.TITLE,
        description: LOG_MESSAGES.HELP.DESCRIPTION,
        fields
      });

      await message.reply({ embeds: [embed] });
    } catch (error) {
      logger.error('[LOGHELP] Command error', error, {
        module: 'LogHelpCommand',
        function: 'execute',
        user: message.author?.id
      });
      const errorEmbed = createErrorEmbed({
        title: LOG_MESSAGES.ERRORS.SYSTEM_ERROR.title,
        description: LOG_MESSAGES.ERRORS.SYSTEM_ERROR.description
      });
      await message.reply({ embeds: [errorEmbed] });
    }
  }
};

