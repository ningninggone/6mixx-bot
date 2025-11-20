/**
 * Close Ticket Command
 * Close ticket and delete channel
 */

// External dependencies
import { ChannelType } from 'discord.js';
import { hasAdministratorPermission } from '../../../utils/checkPermissions.js';
import { createErrorEmbed } from '../../../utils/createEmbed.js';
import { logger } from '../../../utils/logger.js';

// Feature imports
import { ticketService, validationService } from '../services/index.js';
import { MESSAGES } from '../utils/messages.js';

export default {
  name: 'closeticket',
  aliases: ['dongticket'],
  description: 'Đóng ticket và xóa kênh ticket',

  async execute(message, args) {
    try {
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
      const channel = message.channel;

      // Validation: Check channel type
      const channelValidation = validationService.validateChannel(channel);
      if (!channelValidation.success || channel.type === ChannelType.DM) {
        const embed = createErrorEmbed({
          title: MESSAGES.ERRORS.NOT_FOUND_TICKET_CHANNEL.title,
          description: MESSAGES.ERRORS.NOT_FOUND_TICKET_CHANNEL.description
        });
        return message.reply({ embeds: [embed] });
      }

      // Validation: Get ticket config
      const configResult = await ticketService.getConfig(message.guild.id);
      if (!configResult.success) {
        const embed = createErrorEmbed({
          title: MESSAGES.ERRORS.NOT_SETUP.TITLE,
          description: MESSAGES.ERRORS.NOT_SETUP.DESCRIPTION
        });
        return message.reply({ embeds: [embed] });
      }

      // Validation: Check channel is in ticket category
      const locationValidation = ticketService.validateTicketChannel(channel, configResult.data);
      if (!locationValidation.success) {
        const embed = createErrorEmbed({
          title: MESSAGES.ERRORS.NOT_FOUND_TICKET_CHANNEL.title,
          description: MESSAGES.ERRORS.NOT_FOUND_TICKET_CHANNEL.description
        });
        return message.reply({ embeds: [embed] });
      }

      // Parse note from args (optional)
      const note = args.length > 0 ? args.join(' ') : null;

      // Close ticket
      const result = await ticketService.closeTicket(channel.id, message.author.id, note);

      if (!result.success) {
        let errorMsg = MESSAGES.ERRORS.CANNOT_CLOSE_TICKET;
        if (result.error === 'NOT_FOUND') {
          errorMsg = MESSAGES.ERRORS.NOT_FOUND_TICKET;
        } else if (result.error === 'ALREADY_CLOSED') {
          errorMsg = MESSAGES.ERRORS.TICKET_ALREADY_CLOSED;
        }

        const embed = createErrorEmbed(errorMsg);
        return message.reply({ embeds: [embed] });
      }

      // Delete channel
      await channel.delete().catch(err => {
        logger.error('[CLOSETICKET] Error deleting channel', err, {
          module: 'CloseTicketCommand',
          function: 'execute',
          channelId: channel?.id
        });
      });
    } catch (error) {
      logger.error('[CLOSETICKET] Command error', error, {
        module: 'CloseTicketCommand',
        function: 'execute',
        user: message.author?.id
      });
      const errorEmbed = createErrorEmbed({
        title: MESSAGES.ERRORS.CANNOT_CLOSE_TICKET.TITLE,
        description: MESSAGES.ERRORS.CANNOT_CLOSE_TICKET.DESCRIPTION
      });
      await message.reply({ embeds: [errorEmbed] }).catch(() => {});
    }
  }
};
