/**
 * cfshelp - Show confession system help
 */

// External dependencies
import { createErrorEmbed, createInfoEmbed } from '../../../utils/createEmbed.js';

// Feature imports
import { MESSAGES } from '../utils/messages.js';

export default {
  name: 'cfshelp',
  aliases: ['cfsh'],
  description: 'Hiển thị danh sách lệnh của hệ thống confession',

  async execute(message) {
    try {
      const embed = createInfoEmbed({
        title: MESSAGES.HELP.MAIN_TITLE,
        description: MESSAGES.HELP.MAIN_DESCRIPTION,
        fields: [
          {
            name: MESSAGES.HELP.SECTIONS.SETUP.NAME,
            value: MESSAGES.HELP.SECTIONS.SETUP.VALUE,
            inline: false
          },
          {
            name: MESSAGES.HELP.SECTIONS.MANAGEMENT.NAME,
            value: MESSAGES.HELP.SECTIONS.MANAGEMENT.VALUE,
            inline: false
          },
          {
            name: MESSAGES.HELP.SECTIONS.USAGE.NAME,
            value: MESSAGES.HELP.SECTIONS.USAGE.VALUE,
            inline: false
          }
        ]
      });

      await message.reply({ embeds: [embed] });
    } catch (error) {
      console.error('[CFSHELP] Command error:', error);
      const errorEmbed = createErrorEmbed(MESSAGES.ERRORS.SYSTEM_ERROR);
      await message.reply({ embeds: [errorEmbed] }).catch(() => {});
    }
  }
};

