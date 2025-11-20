// External dependencies
import { createErrorEmbed, createInfoEmbed } from '../../../../utils/createEmbed.js';
import { logger } from '../../../../utils/logger.js';

// Feature imports
import { BAUCUA_MESSAGES } from '../utils/messages.js';
import { BAUCUA_CONFIG } from '../utils/config.js';

export default {
  name: 'baucuahelp',
  aliases: ['bchelp', 'bch'],
  description: 'Hiển thị hướng dẫn mini-game Bầu Cua',

  async execute(message) {
    try {
      const fields = [
        {
          name: BAUCUA_MESSAGES.HELP.SECTIONS.USER_COMMANDS.NAME,
          value: BAUCUA_MESSAGES.HELP.SECTIONS.USER_COMMANDS.VALUE,
          inline: false
        },
        {
          name: BAUCUA_MESSAGES.HELP.SECTIONS.RULES.NAME,
          value: BAUCUA_MESSAGES.HELP.SECTIONS.RULES.VALUE(BAUCUA_CONFIG.MIN_BET),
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
            title: BAUCUA_MESSAGES.ERRORS.SYSTEM_ERROR.title,
            description: BAUCUA_MESSAGES.ERRORS.SYSTEM_ERROR.description
          })
        ]
      });
    }
  }
};
