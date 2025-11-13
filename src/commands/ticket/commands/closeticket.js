/**
 * Close Ticket Command
 * Close ticket and delete channel
 */

// External dependencies
import { ChannelType } from 'discord.js';
import { hasAdministratorPermission } from '../../../utils/checkPermissions.js';
import { createErrorEmbed } from '../../../utils/createEmbed.js';

// Feature imports
import { ticketService, validationService } from '../services/index.js';
import { TICKET_MESSAGES } from '../utils/messages.js';

export default {
  name: 'closeticket',
  aliases: ['ct', 'dongticket', 'dongphieu'],
  description: 'Đóng ticket và xóa kênh ticket',

  async execute(message, args) {
    try {
      // Validation: Check Administrator permission
      if (!hasAdministratorPermission(message.member)) {
        return;
      }
      const channel = message.channel;

      // Validation: Check channel type
      const channelValidation = validationService.validateChannel(channel);
      if (!channelValidation.success || channel.type === ChannelType.DM) {
        const embed = createErrorEmbed(TICKET_MESSAGES.ERRORS.NOT_FOUND_TICKET_CHANNEL);
        return message.reply({ embeds: [embed] });
      }

      // Validation: Get ticket config
      const configResult = await ticketService.getConfig(message.guild.id);
      if (!configResult.success) {
        const embed = createErrorEmbed(TICKET_MESSAGES.ERRORS.NOT_SETUP);
        return message.reply({ embeds: [embed] });
      }

      // Validation: Check channel is in ticket category
      const locationValidation = ticketService.validateTicketChannel(channel, configResult.data);
      if (!locationValidation.success) {
        const embed = createErrorEmbed(TICKET_MESSAGES.ERRORS.NOT_FOUND_TICKET_CHANNEL);
        return message.reply({ embeds: [embed] });
      }

      // Parse note from args (optional)
      const note = args.length > 0 ? args.join(' ') : null;

      // Close ticket
      const result = await ticketService.closeTicket(channel.id, message.author.id, note);

      if (!result.success) {
        let errorMsg = TICKET_MESSAGES.ERRORS.CANNOT_CLOSE_TICKET;
        if (result.error === 'NOT_FOUND') {
          errorMsg = TICKET_MESSAGES.ERRORS.NOT_FOUND_TICKET;
        } else if (result.error === 'ALREADY_CLOSED') {
          errorMsg = TICKET_MESSAGES.ERRORS.TICKET_ALREADY_CLOSED;
        }

        const embed = createErrorEmbed(errorMsg);
        return message.reply({ embeds: [embed] });
      }

      // Delete channel
      await channel.delete().catch(err => {
        console.error('[CLOSETICKET] Error deleting channel:', err);
      });
    } catch (error) {
      console.error('[CLOSETICKET] Command error:', error);
      const errorEmbed = createErrorEmbed(TICKET_MESSAGES.ERRORS.CANNOT_CLOSE_TICKET);
      await message.reply({ embeds: [errorEmbed] }).catch(() => {});
    }
  }
};
