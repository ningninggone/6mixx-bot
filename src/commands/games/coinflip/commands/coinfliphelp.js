// External dependencies
import { createErrorEmbed, createInfoEmbed } from '../../../../utils/createEmbed.js';
import { logger } from '../../../../utils/logger.js';

// Feature imports
import { COINFLIP_MESSAGES } from '../utils/messages.js';
import { COINFLIP_CONFIG } from '../utils/config.js';

export default {
  name: 'coinfliphelp',
  aliases: ['cfhelp', 'cfh'],
  description: 'Hiển thị hướng dẫn mini-game Coinflip',

  async execute(message) {
    try {
      const fields = [
        {
          name: COINFLIP_MESSAGES.HELP.SECTIONS.USER_COMMANDS.NAME,
          value: COINFLIP_MESSAGES.HELP.SECTIONS.USER_COMMANDS.VALUE,
          inline: false
        },
        {
          name: COINFLIP_MESSAGES.HELP.SECTIONS.RULES.NAME,
          value: COINFLIP_MESSAGES.HELP.SECTIONS.RULES.VALUE(COINFLIP_CONFIG.MIN_BET),
          inline: false
        }
      ];

      const embed = createInfoEmbed({
        title: COINFLIP_MESSAGES.HELP.MAIN_TITLE,
        description: COINFLIP_MESSAGES.HELP.MAIN_DESCRIPTION,
        fields
      });

      await message.reply({ embeds: [embed] });
    } catch (error) {
      logger.error('[COINFLIPHELP] Command error', error, {
        module: 'CoinflipHelpCommand',
        function: 'execute',
        user: message.author?.id
      });
      await message.reply({
        embeds: [
          createErrorEmbed({
            title: COINFLIP_MESSAGES.ERRORS.SYSTEM_ERROR.TITLE,
            description: COINFLIP_MESSAGES.ERRORS.SYSTEM_ERROR.DESCRIPTION
          })
        ]
      });
    }
  }
};

