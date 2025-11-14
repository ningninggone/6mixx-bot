// External dependencies
import { createErrorEmbed, createInfoEmbed } from '../../../utils/createEmbed.js';

// Feature imports
import { PIN_MESSAGES } from '../utils/messages.js';

export default {
  name: 'pinhelp',
  aliases: ['pinh', 'pincommands'],
  description: 'Hiển thị danh sách lệnh của hệ thống ghim tự động',

  async execute(message) {
    try {
      const embed = createInfoEmbed({
        title: PIN_MESSAGES.HELP.MAIN_TITLE,
        description: PIN_MESSAGES.HELP.MAIN_DESCRIPTION,
        fields: [
          {
            name: PIN_MESSAGES.HELP.SECTIONS.SETUP.NAME,
            value: PIN_MESSAGES.HELP.SECTIONS.SETUP.VALUE,
            inline: false
          },
          {
            name: PIN_MESSAGES.HELP.SECTIONS.MANAGEMENT.NAME,
            value: PIN_MESSAGES.HELP.SECTIONS.MANAGEMENT.VALUE,
            inline: false
          },
          {
            name: PIN_MESSAGES.HELP.SECTIONS.USAGE.NAME,
            value: PIN_MESSAGES.HELP.SECTIONS.USAGE.VALUE,
            inline: false
          }
        ]
      });

      await message.reply({ embeds: [embed] });
    } catch (error) {
      console.error('[PINHELP] Command error:', error);
      await message.reply({
        embeds: [
          createErrorEmbed({
            title: PIN_MESSAGES.ERRORS.SYSTEM_ERROR.TITLE,
            description: PIN_MESSAGES.ERRORS.SYSTEM_ERROR.DESCRIPTION
          })
        ]
      });
    }
  }
};

