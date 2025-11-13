/**
 * Ticket Help Command
 * Display help information for ticket system
 */

// External dependencies
import { hasAdministratorPermission } from '../../../utils/checkPermissions.js';
import { createErrorEmbed, createInfoEmbed } from '../../../utils/createEmbed.js';

// Feature imports
import { TICKET_MESSAGES } from '../utils/messages.js';

export default {
  name: 'tickethelp',
  aliases: ['th', 'ticketh'],
  description: 'Hiển thị danh sách lệnh của hệ thống ticket',

  async execute(message) {
    try {
      // Validation: Check Administrator permission
      if (!hasAdministratorPermission(message.member)) {
        return;
      }

      const fields = [
        {
          name: TICKET_MESSAGES.HELP.SECTIONS.SETUP.NAME,
          value: TICKET_MESSAGES.HELP.SECTIONS.SETUP.VALUE,
          inline: false
        },
        {
          name: TICKET_MESSAGES.HELP.SECTIONS.MANAGEMENT.NAME,
          value: TICKET_MESSAGES.HELP.SECTIONS.MANAGEMENT.VALUE,
          inline: false
        },
        {
          name: TICKET_MESSAGES.HELP.SECTIONS.USAGE.NAME,
          value: TICKET_MESSAGES.HELP.SECTIONS.USAGE.VALUE,
          inline: false
        }
      ];

      const embed = createInfoEmbed({
        title: TICKET_MESSAGES.HELP.MAIN_TITLE,
        description: TICKET_MESSAGES.HELP.MAIN_DESCRIPTION,
        fields
      });

      await message.reply({ embeds: [embed] });
    } catch (error) {
      console.error('[TICKETHELP] Command error:', error);
      const errorEmbed = createErrorEmbed(TICKET_MESSAGES.ERRORS.SYSTEM_ERROR);
      await message.reply({ embeds: [errorEmbed] });
    }
  }
};
