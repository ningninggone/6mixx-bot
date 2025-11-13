// External dependencies
import { WORDCHAIN_CONFIG } from '../../../config/wordchain.js';

// Utilities
import { hasAdministratorPermission } from '../../../utils/checkPermissions.js';
import { createErrorEmbed, createInfoEmbed } from '../../../utils/createEmbed.js';

// Feature imports
import { WORDCHAIN_MESSAGES } from '../utils/messages.js';

export default {
  name: 'wchelp',
  aliases: ['wch', 'wccommands'],
  description: 'Hiển thị danh sách lệnh của trò chơi nối từ',

  async execute(message) {
    try {
      // Build fields array dynamically based on permissions
      const fields = [];

      // Admin-only section: Game management commands
      if (hasAdministratorPermission(message.member)) {
        fields.push({
          name: WORDCHAIN_MESSAGES.HELP.SECTIONS.MANAGEMENT.NAME,
          value: WORDCHAIN_MESSAGES.HELP.SECTIONS.MANAGEMENT.VALUE,
          inline: false
        });
      }

      // Public sections
      fields.push(
        {
          name: WORDCHAIN_MESSAGES.HELP.SECTIONS.HELP_COMMANDS.NAME,
          value: WORDCHAIN_MESSAGES.HELP.SECTIONS.HELP_COMMANDS.VALUE(
            WORDCHAIN_CONFIG.MAX_SEARCH_PER_GAME
          ),
          inline: false
        },
        {
          name: WORDCHAIN_MESSAGES.HELP.SECTIONS.RULES.NAME,
          value: WORDCHAIN_MESSAGES.HELP.SECTIONS.RULES.VALUE,
          inline: false
        },
        {
          name: WORDCHAIN_MESSAGES.HELP.SECTIONS.AWARD.NAME,
          value: WORDCHAIN_MESSAGES.HELP.SECTIONS.AWARD.VALUE,
          inline: false
        }
      );

      const embed = createInfoEmbed({
        title: WORDCHAIN_MESSAGES.HELP.MAIN_TITLE,
        description: WORDCHAIN_MESSAGES.HELP.MAIN_DESCRIPTION,
        fields
      });

      await message.reply({ embeds: [embed] });
    } catch (error) {
      console.error('[WCHELP] Command error:', error);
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
