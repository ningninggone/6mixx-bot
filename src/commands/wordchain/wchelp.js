import { WORDCHAIN_CONFIG } from '../constants/config.js';
import { createErrorEmbed, createInfoEmbed } from '../../utils/createEmbed.js';
import { WORDCHAIN_MESSAGES } from './messages.js';

export default {
  name: 'wchelp',
  aliases: ['wch', 'wccommands'],
  description: 'Hiển thị danh sách lệnh của trò chơi nối từ',

  async execute(message) {
    try {
      const embed = createInfoEmbed(
        WORDCHAIN_MESSAGES.HELP.MAIN_TITLE,
        WORDCHAIN_MESSAGES.HELP.MAIN_DESCRIPTION,
        [
          {
            name: WORDCHAIN_MESSAGES.HELP.SECTIONS.MANAGEMENT.NAME,
            value: WORDCHAIN_MESSAGES.HELP.SECTIONS.MANAGEMENT.VALUE,
            inline: false,
          },
          {
            name: WORDCHAIN_MESSAGES.HELP.SECTIONS.HELP_COMMANDS.NAME,
            value: WORDCHAIN_MESSAGES.HELP.SECTIONS.HELP_COMMANDS.VALUE(
              WORDCHAIN_CONFIG.MAX_SEARCH_PER_GAME
            ),
            inline: false,
          },
          {
            name: WORDCHAIN_MESSAGES.HELP.SECTIONS.RULES.NAME,
            value: WORDCHAIN_MESSAGES.HELP.SECTIONS.RULES.VALUE,
            inline: false,
          },
        ]
      );

      await message.reply({ embeds: [embed] });

      setTimeout(
        () => message.delete().catch(() => {}),
        WORDCHAIN_CONFIG.HELP_MESSAGE_DELETE_DELAY
      );
    } catch (err) {
      console.error('[WHELP] Command error:', err);
      await message.reply({
        embeds: [
          createErrorEmbed(
            WORDCHAIN_MESSAGES.ERRORS.SYSTEM_ERROR.TITLE,
            WORDCHAIN_MESSAGES.ERRORS.SYSTEM_ERROR.DESCRIPTION
          ),
        ],
      });
    }
  },
};
