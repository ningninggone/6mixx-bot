/**
 * voicehelp - TempVoice Help Command
 * Displays comprehensive guide for temp voice system
 */

// External dependencies
import { createErrorEmbed, createInfoEmbed } from '../../../utils/createEmbed.js';
import { logger } from '../../../utils/logger.js';

// Feature imports
import { TV_MESSAGES as MESSAGES } from '../utils/messages.js';
import {
  filterCommandsByPermission,
  getAdminCommands
} from '../../../utils/helpPermissionHelper.js';

export default {
  name: 'voicehelp',
  aliases: ['vh'],
  description: 'Hiển thị hướng dẫn hệ thống Temp Voice',

  async execute(message) {
    try {
      // Define all commands in tempvoice module
      const allCommands = [
        'voicesetup',
        'voicerename',
        'voicelimit',
        'voicelock',
        'voiceunlock',
        'voicetrust',
        'voiceuntrust',
        'voiceinfo',
        'voicereset'
      ];

      // Get admin commands
      const adminCommands = getAdminCommands(allCommands);

      // Filter admin commands by permission
      const allowedAdminCommands = filterCommandsByPermission(
        message.member,
        adminCommands
      );

      // Build fields
      const fields = [];

      // Add ADMIN_COMMANDS field if user has permission for at least one admin command
      if (allowedAdminCommands.length > 0) {
        fields.push({
          name: MESSAGES.HELP.SECTIONS.ADMIN_COMMANDS.NAME,
          value: MESSAGES.HELP.SECTIONS.ADMIN_COMMANDS.VALUE(allowedAdminCommands),
          inline: false
        });
      }

      // Add USER_COMMANDS field (always visible)
      fields.push({
        name: MESSAGES.HELP.SECTIONS.USER_COMMANDS.NAME,
        value: MESSAGES.HELP.SECTIONS.USER_COMMANDS.VALUE(),
        inline: false
      });

      // Add RULES field
      fields.push({
        name: MESSAGES.HELP.SECTIONS.RULES.NAME,
        value: MESSAGES.HELP.SECTIONS.RULES.VALUE,
        inline: false
      });

      const embed = createInfoEmbed({
        title: MESSAGES.HELP.MAIN_TITLE,
        fields
      });

      await message.reply({ embeds: [embed] });

      // Log
      logger.info('[VOICEHELP] Help displayed', {
        module: 'VoiceHelpCommand',
        function: 'execute',
        user: message.author.id
      });
    } catch (error) {
      logger.error('[VOICEHELP] Command error', error, {
        module: 'VoiceHelpCommand',
        function: 'execute',
        user: message.author?.id
      });
      const errorEmbed = createErrorEmbed({
        title: MESSAGES.ERRORS.LOAD_FAILED.TITLE,
        description: MESSAGES.ERRORS.LOAD_FAILED.DESCRIPTION
      });
      await message.reply({ embeds: [errorEmbed] }).catch(() => {});
    }
  }
};
