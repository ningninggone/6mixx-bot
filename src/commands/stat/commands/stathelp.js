/**
 * Stat Help Command
 * Display help information for stat system
 */

import { createErrorEmbed, createInfoEmbed } from '../../../utils/createEmbed.js';
import { STAT_MESSAGES } from '../utils/messages.js';

export default {
  name: 'stathelp',
  aliases: ['statshelp', 'statistichelp', 'sh'],
  description: 'Hiển thị danh sách lệnh của hệ thống thống kê',

  async execute(message) {
    try {
      const embed = createInfoEmbed({
        title: STAT_MESSAGES.HELP.MAIN_TITLE,
        description: STAT_MESSAGES.HELP.MAIN_DESCRIPTION,
        fields: [
          {
            name: STAT_MESSAGES.HELP.SECTIONS.SETUP.NAME,
            value: STAT_MESSAGES.HELP.SECTIONS.SETUP.VALUE,
            inline: false
          },
          {
            name: STAT_MESSAGES.HELP.SECTIONS.MEMBER_STAT.NAME,
            value: STAT_MESSAGES.HELP.SECTIONS.MEMBER_STAT.VALUE,
            inline: false
          },
          {
            name: STAT_MESSAGES.HELP.SECTIONS.ROLE_STAT.NAME,
            value: STAT_MESSAGES.HELP.SECTIONS.ROLE_STAT.VALUE,
            inline: false
          },
          {
            name: STAT_MESSAGES.HELP.SECTIONS.AUTO_UPDATE.NAME,
            value: STAT_MESSAGES.HELP.SECTIONS.AUTO_UPDATE.VALUE,
            inline: false
          }
        ]
      });

      await message.reply({ embeds: [embed] });
    } catch (error) {
      console.error('❌ [stathelp] Error:', error);
      const errorEmbed = createErrorEmbed(STAT_MESSAGES.ERRORS.SYSTEM_ERROR);
      await message.reply({ embeds: [errorEmbed] });
    }
  }
};
