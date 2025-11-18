/**
 * Ticket Help Command
 * Display help information for ticket system
 */

// External dependencies
import { hasAdministratorPermission } from '../../../utils/checkPermissions.js';
import { createErrorEmbed, createInfoEmbed } from '../../../utils/createEmbed.js';
import { logger } from '../../../utils/logger.js';

// Feature imports
import { MESSAGES } from '../utils/messages.js';

export default {
  name: 'tickethelp',
  aliases: ['th'],
  description: 'Hiển thị danh sách lệnh của hệ thống ticket',

  async execute(message) {
    try {
      // Validation: Check Administrator permission
      if (!hasAdministratorPermission(message.member)) {
        return message.reply({
          embeds: [
            createErrorEmbed({
              title: MESSAGES.PERMISSIONS.NO_PERMISSION.TITLE,
              description: MESSAGES.PERMISSIONS.NO_PERMISSION.DESCRIPTION('Quản Trị')
            })
          ]
        });
      }

      const fields = [
        {
          name: MESSAGES.HELP.SECTIONS.HELP_COMMANDS.NAME,
          value: MESSAGES.HELP.SECTIONS.HELP_COMMANDS.VALUE(),
          inline: false
        },
        {
          name: MESSAGES.HELP.SECTIONS.RULES.NAME,
          value: MESSAGES.HELP.SECTIONS.RULES.VALUE,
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
      const errorEmbed = createErrorEmbed(MESSAGES.ERRORS.SYSTEM_ERROR);
      await message.reply({ embeds: [errorEmbed] });
    }
  }
};
