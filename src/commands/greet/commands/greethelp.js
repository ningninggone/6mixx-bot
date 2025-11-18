import { createErrorEmbed, createInfoEmbed } from '../../../utils/createEmbed.js';
import { GREET_MESSAGES } from '../utils/messages.js';
import { logger } from '../../../utils/logger.js';

export default {
  name: 'greethelp',
  aliases: ['gh'],
  description: 'Hiển thị hướng dẫn thiết lập hệ thống greet',

  async execute(message) {
    try {
      const prefix = process.env.DEFAULT_PREFIX ?? '.';

      const embed = createInfoEmbed({
        title: GREET_MESSAGES.HELP.TITLE,
        description: GREET_MESSAGES.HELP.DESCRIPTION,
        fields: [
          {
            name: GREET_MESSAGES.HELP.SECTIONS.SETUP.NAME,
            value: GREET_MESSAGES.HELP.SECTIONS.SETUP.VALUE(prefix),
            inline: false
          },
          {
            name: GREET_MESSAGES.HELP.SECTIONS.USAGE.NAME,
            value: GREET_MESSAGES.HELP.SECTIONS.USAGE.VALUE,
            inline: false
          },
          {
            name: GREET_MESSAGES.HELP.SECTIONS.EXAMPLES.NAME,
            value: GREET_MESSAGES.HELP.SECTIONS.EXAMPLES.VALUE(prefix),
            inline: false
          }
        ]
      });

      await message.reply({ embeds: [embed] });
    } catch (error) {
      logger.error('[GREETHELP] Command error', error, {
        module: 'GreetHelpCommand',
        function: 'execute',
        user: message.author?.id
      });
      const errorEmbed = createErrorEmbed(GREET_MESSAGES.ERRORS.SYSTEM);
      await message.reply({ embeds: [errorEmbed] });
    }
  }
};

