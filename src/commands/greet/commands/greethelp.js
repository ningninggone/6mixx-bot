// External dependencies
import { createErrorEmbed, createInfoEmbed } from '../../../utils/createEmbed.js';
import { logger } from '../../../utils/logger.js';

// Feature imports
import { GREET_MESSAGES } from '../utils/messages.js';
import {
  filterCommandsByPermission,
  getAdminCommands
} from '../../../utils/helpPermissionHelper.js';

export default {
  name: 'greethelp',
  aliases: ['gh'],
  description: 'Hiển thị hướng dẫn thiết lập hệ thống greet',

  async execute(message) {
    try {
      const prefix = process.env.DEFAULT_PREFIX ?? '.';

      // Define all commands in greet module
      const allCommands = ['greet', 'greetlist'];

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
          name: GREET_MESSAGES.HELP.SECTIONS.ADMIN_COMMANDS.NAME,
          value: GREET_MESSAGES.HELP.SECTIONS.ADMIN_COMMANDS.VALUE(allowedAdminCommands),
          inline: false
        });
      }

      // Add RULES field
      fields.push({
        name: GREET_MESSAGES.HELP.SECTIONS.RULES.NAME,
        value: GREET_MESSAGES.HELP.SECTIONS.RULES.VALUE(prefix),
        inline: false
      });

      const embed = createInfoEmbed({
        title: GREET_MESSAGES.HELP.TITLE,
        description: GREET_MESSAGES.HELP.DESCRIPTION,
        fields
      });

      await message.reply({ embeds: [embed] });
    } catch (error) {
      logger.error('[GREETHELP] Command error', error, {
        module: 'GreetHelpCommand',
        function: 'execute',
        user: message.author?.id
      });
      const errorEmbed = createErrorEmbed({
        title: GREET_MESSAGES.ERRORS.SYSTEM.title,
        description: GREET_MESSAGES.ERRORS.SYSTEM.description
      });
      await message.reply({ embeds: [errorEmbed] });
    }
  }
};

