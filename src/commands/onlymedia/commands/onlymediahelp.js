// External dependencies
import { createErrorEmbed, createInfoEmbed } from '../../../utils/createEmbed.js';
import { logger } from '../../../utils/logger.js';

// Feature imports
import { ONLYMEDIA_MESSAGES } from '../utils/messages.js';
import {
  filterCommandsByPermission,
  getAdminCommands
} from '../../../utils/helpPermissionHelper.js';

export default {
  name: 'onlymediahelp',
  aliases: ['omh'],
  description: 'Hiển thị danh sách lệnh của hệ thống chỉ được nhắn kèm ảnh/video',

  async execute(message) {
    try {
      // Define all commands in onlymedia module
      const allCommands = ['onlymedia', 'onlymedialist'];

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
          name: ONLYMEDIA_MESSAGES.HELP.SECTIONS.ADMIN_COMMANDS.NAME,
          value: ONLYMEDIA_MESSAGES.HELP.SECTIONS.ADMIN_COMMANDS.VALUE(allowedAdminCommands),
          inline: false
        });
      }

      // Add RULES field
      fields.push({
        name: ONLYMEDIA_MESSAGES.HELP.SECTIONS.RULES.NAME,
        value: ONLYMEDIA_MESSAGES.HELP.SECTIONS.RULES.VALUE,
        inline: false
      });

      const embed = createInfoEmbed({
        title: ONLYMEDIA_MESSAGES.HELP.MAIN_TITLE,
        fields
      });

      await message.reply({ embeds: [embed] });
    } catch (error) {
      logger.error('[ONLYMEDIAHELP] Command error', error, {
        module: 'OnlyMediaHelpCommand',
        function: 'execute',
        user: message.author?.id
      });
      const errorEmbed = createErrorEmbed({
        title: ONLYMEDIA_MESSAGES.ERRORS.CANNOT_LOAD_LIST.title,
        description: ONLYMEDIA_MESSAGES.ERRORS.CANNOT_LOAD_LIST.description
      });
      await message.reply({ embeds: [errorEmbed] });
    }
  }
};

