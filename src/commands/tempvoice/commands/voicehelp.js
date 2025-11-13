/**
 * voicehelp - TempVoice Help Command
 * Displays comprehensive guide for temp voice system
 */

import { createErrorEmbed, createInfoEmbed } from '../../../utils/createEmbed.js';
import { TEMPVOICE_MESSAGES as MESSAGES } from '../utils/messages.js';

export default {
  name: 'voicehelp',
  aliases: ['vh', 'voicecommands'],
  description: 'Hiển thị hướng dẫn hệ thống Temp Voice',

  async execute(message) {
    try {
      const embed = createInfoEmbed({
        title: MESSAGES.HELP.MAIN_TITLE,
        description: MESSAGES.HELP.MAIN_DESCRIPTION,
        fields: [
          {
            name: MESSAGES.HELP.SECTIONS.MANAGEMENT.NAME,
            value: MESSAGES.HELP.SECTIONS.MANAGEMENT.VALUE,
            inline: false
          },
          {
            name: MESSAGES.HELP.SECTIONS.USAGE.NAME,
            value: MESSAGES.HELP.SECTIONS.USAGE.VALUE,
            inline: false
          }
        ]
      });

      await message.reply({ embeds: [embed] });

      // Log
      console.log(`📖 [voicehelp] Help displayed for ${message.author.tag} in ${message.guild.name}`);
    } catch (error) {
      console.error('❌ [voicehelp] Unexpected error:', error);
      const errorEmbed = createErrorEmbed(MESSAGES.ERRORS.LOAD_FAILED);
      await message.reply({ embeds: [errorEmbed] }).catch(() => {});
    }
  }
};

