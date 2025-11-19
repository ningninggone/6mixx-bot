// External dependencies
import { createErrorEmbed, createInfoEmbed } from '../../../utils/createEmbed.js';
import { logger } from '../../../utils/logger.js';

// Feature imports
import { WORDCHAIN_CONFIG } from '../utils/config.js';
import { WORDCHAIN_MESSAGES } from '../utils/messages.js';
import {
  filterCommandsByPermission,
  getAdminCommands
} from '../../../utils/helpPermissionHelper.js';

export default {
  name: 'wchelp',
  aliases: ['wch'],
  description: 'Hiển thị danh sách lệnh của trò chơi nối từ',

  async execute(message) {
    try {
      // Define all commands in wordchain module
      const allCommands = ['wcstart', 'wcreset', 'wcsearch', 'wcadd', 'wchelp'];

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
          name: WORDCHAIN_MESSAGES.HELP.SECTIONS.ADMIN_COMMANDS.NAME,
          value: WORDCHAIN_MESSAGES.HELP.SECTIONS.ADMIN_COMMANDS.VALUE(allowedAdminCommands),
          inline: false
        });
      }

      // Add USER_COMMANDS field (always visible)
      fields.push({
        name: WORDCHAIN_MESSAGES.HELP.SECTIONS.USER_COMMANDS.NAME,
        value: WORDCHAIN_MESSAGES.HELP.SECTIONS.USER_COMMANDS.VALUE(
          WORDCHAIN_CONFIG.MAX_SEARCH_PER_GAME
        ),
        inline: false
      });

      // Add RULES field
      fields.push({
        name: WORDCHAIN_MESSAGES.HELP.SECTIONS.RULES.NAME,
        value: WORDCHAIN_MESSAGES.HELP.SECTIONS.RULES.VALUE,
        inline: false
      });

      const embed = createInfoEmbed({
        title: WORDCHAIN_MESSAGES.HELP.MAIN_TITLE,
        fields
      });

      await message.reply({ embeds: [embed] });
    } catch (error) {
      logger.error('[WCHELP] Command error', error, {
        module: 'WcHelpCommand',
        function: 'execute',
        user: message.author?.id
      });
      await message.reply({
        embeds: [
          createErrorEmbed({
            title: WORDCHAIN_MESSAGES.ERRORS.SYSTEM_ERROR.TITLE,
            description: WORDCHAIN_MESSAGES.ERRORS.SYSTEM_ERROR.DESCRIPTION
          })
        ]
      });
    }
  }
};
