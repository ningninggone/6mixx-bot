// External dependencies
import { createErrorEmbed, createInfoEmbed } from '../../../../utils/createEmbed.js';
import { logger } from '../../../../utils/logger.js';

// Feature imports
import { BLACKJACK_MESSAGES } from '../utils/messages.js';

export default {
  name: 'blackjackhelp',
  aliases: ['bjhelp', 'bjh'],
  description: 'Hiển thị hướng dẫn mini-game Blackjack',

  async execute(message) {
    try {
      const fields = [
        {
          name: BLACKJACK_MESSAGES.HELP.SECTIONS.USER_COMMANDS.NAME,
          value: BLACKJACK_MESSAGES.HELP.SECTIONS.USER_COMMANDS.VALUE,
          inline: false
        },
        {
          name: BLACKJACK_MESSAGES.HELP.SECTIONS.RULES.NAME,
          value: BLACKJACK_MESSAGES.HELP.SECTIONS.RULES.VALUE,
          inline: false
        },
        {
          name: BLACKJACK_MESSAGES.HELP.SECTIONS.SCORING.NAME,
          value: BLACKJACK_MESSAGES.HELP.SECTIONS.SCORING.VALUE,
          inline: false
        },
        {
          name: BLACKJACK_MESSAGES.HELP.SECTIONS.RESULT_RULES.NAME,
          value: BLACKJACK_MESSAGES.HELP.SECTIONS.RESULT_RULES.VALUE,
          inline: false
        },
        {
          name: BLACKJACK_MESSAGES.HELP.SECTIONS.PAYOUTS.NAME,
          value: BLACKJACK_MESSAGES.HELP.SECTIONS.PAYOUTS.VALUE,
          inline: false
        }
      ];

      const embed = createInfoEmbed({
        title: BLACKJACK_MESSAGES.HELP.MAIN_TITLE,
        description: BLACKJACK_MESSAGES.HELP.MAIN_DESCRIPTION,
        fields
      });

      await message.reply({ embeds: [embed] });
    } catch (error) {
      logger.error('[BLACKJACKHELP] Command error', error, {
        module: 'BlackjackHelpCommand',
        function: 'execute',
        user: message.author?.id
      });
      await message.reply({
        embeds: [
          createErrorEmbed({
            title: BLACKJACK_MESSAGES.ERRORS.SYSTEM_ERROR.TITLE,
            description: BLACKJACK_MESSAGES.ERRORS.SYSTEM_ERROR.DESCRIPTION
          })
        ]
      });
    }
  }
};

