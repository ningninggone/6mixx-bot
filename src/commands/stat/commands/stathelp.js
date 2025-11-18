/**
 * Stat Help Command
 * Display help information for stat system
 */

import { createErrorEmbed, createInfoEmbed } from '../../../utils/createEmbed.js';
import { logger } from '../../../utils/logger.js';
import { STAT_MESSAGES } from '../utils/messages.js';

export default {
  name: 'stathelp',
  aliases: ['sh'],
  description: 'Hiển thị danh sách lệnh của hệ thống thống kê',

  async execute(message) {
    try {
      const embed = createInfoEmbed({
        title: STAT_MESSAGES.HELP.MAIN_TITLE,
        fields: [
          {
            name: STAT_MESSAGES.HELP.SECTIONS.HELP_COMMANDS.NAME,
            value: STAT_MESSAGES.HELP.SECTIONS.HELP_COMMANDS.VALUE(),
            inline: false
          },
          {
            name: STAT_MESSAGES.HELP.SECTIONS.RULES.NAME,
            value: STAT_MESSAGES.HELP.SECTIONS.RULES.VALUE,
            inline: false
          },
          {
            name: STAT_MESSAGES.HELP.SECTIONS.AWARD.NAME,
            value: STAT_MESSAGES.HELP.SECTIONS.AWARD.VALUE,
            inline: false
          }
        ]
      });

      await message.reply({ embeds: [embed] });
    } catch (error) {
      logger.error('❌ [stathelp] Error', error, {
        module: 'StatHelpCommand',
        function: 'execute',
        user: message.author?.id
      });
      const errorEmbed = createErrorEmbed(STAT_MESSAGES.ERRORS.SYSTEM_ERROR);
      await message.reply({ embeds: [errorEmbed] });
    }
  }
};
