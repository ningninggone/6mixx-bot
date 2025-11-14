/**
 * cfshelp - Show confession system help
 */

// External dependencies
import { createErrorEmbed, createInfoEmbed } from '../../../utils/createEmbed.js';

// Feature imports
import { CONFESSION_MESSAGES } from '../utils/messages.js';

export default {
  name: 'cfshelp',
  aliases: ['cfsh'],
  description: 'Hiển thị danh sách lệnh của hệ thống confession',

  async execute(message) {
    try {
      const embed = createInfoEmbed({
        title: CONFESSION_MESSAGES.HELP.MAIN_TITLE,
        description: CONFESSION_MESSAGES.HELP.MAIN_DESCRIPTION,
        fields: [
          {
            name: CONFESSION_MESSAGES.HELP.SECTIONS.SETUP.NAME,
            value: CONFESSION_MESSAGES.HELP.SECTIONS.SETUP.VALUE,
            inline: false
          },
          {
            name: CONFESSION_MESSAGES.HELP.SECTIONS.MANAGEMENT.NAME,
            value: CONFESSION_MESSAGES.HELP.SECTIONS.MANAGEMENT.VALUE,
            inline: false
          },
          {
            name: CONFESSION_MESSAGES.HELP.SECTIONS.USAGE.NAME,
            value: CONFESSION_MESSAGES.HELP.SECTIONS.USAGE.VALUE,
            inline: false
          }
        ]
      });

      await message.reply({ embeds: [embed] });
    } catch (error) {
      console.error('[CFSHELP] Command error:', error);
      const errorEmbed = createErrorEmbed(CONFESSION_MESSAGES.ERRORS.SYSTEM_ERROR);
      await message.reply({ embeds: [errorEmbed] }).catch(() => {});
    }
  }
};

