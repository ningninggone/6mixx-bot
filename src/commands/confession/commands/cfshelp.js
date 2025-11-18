/**
 * cfshelp - Show confession system help
 */

// External dependencies
import { createErrorEmbed, createInfoEmbed } from '../../../utils/createEmbed.js';

// Feature imports
import { MESSAGES } from '../utils/messages.js';
import { logger } from '../../../utils/logger.js';

export default {
  name: 'cfshelp',
  aliases: ['cfsh'],
  description: 'Hiển thị danh sách lệnh của hệ thống confession',

  async execute(message) {
    try {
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
    } catch (error) {
      logger.error('[CFSHELP] Command error', error, {
        module: 'CfsHelpCommand',
        function: 'execute',
        user: message.author?.id
      });
      const errorEmbed = createErrorEmbed(MESSAGES.ERRORS.SYSTEM_ERROR);
      await message.reply({ embeds: [errorEmbed] }).catch(() => {});
    }
  }
};
