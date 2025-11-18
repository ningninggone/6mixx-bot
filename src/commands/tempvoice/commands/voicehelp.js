/**
 * voicehelp - TempVoice Help Command
 * Displays comprehensive guide for temp voice system
 */

import { hasAdministratorPermission } from '../../../utils/checkPermissions.js';
import { createErrorEmbed, createInfoEmbed } from '../../../utils/createEmbed.js';
import { TV_MESSAGES as MESSAGES } from '../utils/messages.js';
import { logger } from '../../../utils/logger.js';

export default {
  name: 'voicehelp',
  aliases: ['vh'],
  description: 'Hiển thị hướng dẫn hệ thống Temp Voice',

  async execute(message) {
    try {
      const fields = [];
      if (hasAdministratorPermission(message.member)) {
        fields.push({
          name: MESSAGES.HELP.SECTIONS.HELP_COMMANDS.NAME,
          value: MESSAGES.HELP.SECTIONS.HELP_COMMANDS.VALUE(),
          inline: false
        });
        fields.push({
          name: MESSAGES.HELP.SECTIONS.RULES.NAME,
          value: MESSAGES.HELP.SECTIONS.RULES.VALUE,
          inline: false
        });
      }
      const embed = createInfoEmbed({
        title: MESSAGES.HELP.MAIN_TITLE,
        fields
      });

      await message.reply({ embeds: [embed] });

      // Log
      logger.info(`Help displayed for ${message.author.tag} in ${message.guild.name}`, {
        module: 'VoiceHelpCommand',
        function: 'execute',
        user: message.author.id
      });
    } catch (error) {
      logger.error('[voicehelp] Unexpected error', error, {
        module: 'VoiceHelpCommand',
        function: 'execute',
        user: message.author?.id
      });
      const errorEmbed = createErrorEmbed(MESSAGES.ERRORS.LOAD_FAILED);
      await message.reply({ embeds: [errorEmbed] }).catch(() => {});
    }
  }
};
