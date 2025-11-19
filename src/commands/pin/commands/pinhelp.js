// External dependencies
import { createErrorEmbed, createInfoEmbed } from '../../../utils/createEmbed.js';
import { logger } from '../../../utils/logger.js';

// Feature imports
import { PIN_MESSAGES } from '../utils/messages.js';

export default {
  name: 'pinhelp',
  aliases: ['ph'],
  description: 'Hiển thị danh sách lệnh của hệ thống ghim tự động',

  async execute(message) {
    try {
      const embed = createInfoEmbed({
        title: PIN_MESSAGES.HELP.MAIN_TITLE,
        fields: [
          {
            name: PIN_MESSAGES.HELP.SECTIONS.USER_COMMANDS.NAME,
            value: PIN_MESSAGES.HELP.SECTIONS.USER_COMMANDS.VALUE(),
            inline: false
          },
          {
            name: PIN_MESSAGES.HELP.SECTIONS.RULES.NAME,
            value: PIN_MESSAGES.HELP.SECTIONS.RULES.VALUE,
            inline: false
          }
        ]
      });

      await message.reply({ embeds: [embed] });
    } catch (error) {
      logger.error('[PINHELP] Command error', error, {
        module: 'PinHelpCommand',
        function: 'execute',
        user: message.author?.id
      });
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

