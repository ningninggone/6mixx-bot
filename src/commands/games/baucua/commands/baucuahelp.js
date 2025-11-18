// External dependencies
import { createErrorEmbed, createInfoEmbed } from '../../../../utils/createEmbed.js';

// Feature imports
import { BAUCUA_MESSAGES } from '../utils/messages.js';
import { BAUCUA_CONFIG } from '../utils/config.js';
import { logger } from '../../../../utils/logger.js';

export default {
  name: 'baucuahelp',
  aliases: ['bchelp', 'bch'],
  description: 'Hiển thị hướng dẫn mini-game Bầu Cua',

  async execute(message) {
    try {
      const fields = [
        {
          name: BAUCUA_MESSAGES.HELP.SECTIONS.COMMANDS.NAME,
          value: BAUCUA_MESSAGES.HELP.SECTIONS.COMMANDS.VALUE,
          inline: false
        },
        {
          name: BAUCUA_MESSAGES.HELP.SECTIONS.FACES.NAME,
          value: BAUCUA_MESSAGES.HELP.SECTIONS.FACES.VALUE,
          inline: false
        },
        {
          name: BAUCUA_MESSAGES.HELP.SECTIONS.BETTING.NAME,
          value: BAUCUA_MESSAGES.HELP.SECTIONS.BETTING.VALUE(BAUCUA_CONFIG.MIN_BET),
          inline: false
        },
        {
          name: BAUCUA_MESSAGES.HELP.SECTIONS.REWARDS.NAME,
          value: BAUCUA_MESSAGES.HELP.SECTIONS.REWARDS.VALUE,
          inline: false
        }
      ];

      const embed = createInfoEmbed({
        title: BAUCUA_MESSAGES.HELP.MAIN_TITLE,
        description: BAUCUA_MESSAGES.HELP.MAIN_DESCRIPTION,
        fields
      });

      await message.reply({ embeds: [embed] });
    } catch (error) {
      logger.error('[BAUCUAHELP] Command error', error, {
        module: 'BaucuaHelpCommand',
        function: 'execute',
        user: message.author?.id
      });
      await message.reply({
        embeds: [
          createErrorEmbed({
            title: BAUCUA_MESSAGES.ERRORS.SYSTEM_ERROR.TITLE,
            description: BAUCUA_MESSAGES.ERRORS.SYSTEM_ERROR.DESCRIPTION
          })
        ]
      });
    }
  }
};
