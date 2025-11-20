/**
 * Ticket Help Command
 * Display help information for ticket system
 */

// External dependencies
import { createErrorEmbed, createInfoEmbed } from '../../../utils/createEmbed.js';
import { logger } from '../../../utils/logger.js';

// Feature imports
import { MESSAGES } from '../utils/messages.js';
import {
  filterCommandsByPermission,
  getAdminCommands
} from '../../../utils/helpPermissionHelper.js';

export default {
  name: 'tickethelp',
  aliases: ['th'],
  description: 'Hiển thị danh sách lệnh của hệ thống ticket',

  async execute(message) {
    try {
      // Define all commands in ticket module
      const allCommands = [
        'reportsetup',
        'feedbacksetup',
        'reportlist',
        'feedbacklist',
        'closeticket'
      ];

      // Get admin commands
      const adminCommands = getAdminCommands(allCommands);

      // Filter admin commands by permission
      const allowedAdminCommands = filterCommandsByPermission(
        message.member,
        adminCommands
      );

      // If user doesn't have permission for any admin command, show error
      if (allowedAdminCommands.length === 0) {
        return message.reply({
          embeds: [
            createErrorEmbed({
              title: MESSAGES.PERMISSIONS.NO_PERMISSION.TITLE,
              description: MESSAGES.PERMISSIONS.NO_PERMISSION.DESCRIPTION('Quản Trị')
            })
          ]
        });
      }

      // Build fields
      const fields = [
        {
          name: MESSAGES.HELP.SECTIONS.ADMIN_COMMANDS.NAME,
          value: MESSAGES.HELP.SECTIONS.ADMIN_COMMANDS.VALUE(allowedAdminCommands),
          inline: false
        }
      ];

      const embed = createInfoEmbed({
        title: MESSAGES.HELP.MAIN_TITLE,
        fields
      });

      await message.reply({ embeds: [embed] });
    } catch (error) {
      logger.error('[TICKETHELP] Command error', error, {
        module: 'TicketHelpCommand',
        function: 'execute',
        user: message.author?.id
      });
      const errorEmbed = createErrorEmbed({
        title: MESSAGES.ERRORS.SYSTEM_ERROR.TITLE,
        description: MESSAGES.ERRORS.SYSTEM_ERROR.DESCRIPTION
      });
      await message.reply({ embeds: [errorEmbed] });
    }
  }
};
