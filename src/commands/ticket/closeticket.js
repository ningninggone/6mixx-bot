import { ChannelType } from 'discord.js';
import { hasAdministratorPermission } from '../../utils/checkPermissions.js';
import { createErrorEmbed } from '../../utils/createEmbed.js';
import { getTicketByChannelId } from './utils/ticketHelpers.js';
import { Ticket } from '../../database/models/Ticket.js';
import { TICKET_STATUS } from '../../config/ticket.js';
import { getTicketConfig } from './utils/getTicketConfig.js';
import { MESSAGES } from '../../messages/ticket.js';

export default {
  name: 'closeticket',
  description: 'Đóng ticket và xóa kênh ticket',

  async execute(message, args) {
    try {
      // Kiểm tra quyền Admin
      if (!hasAdministratorPermission(message.member)) {
        const embed = createErrorEmbed(
          MESSAGES.ERRORS.INSUFFICIENT_PERMISSION_CLOSE
        );
        return message.reply({ embeds: [embed] });
      }

      const channel = message.channel;

      // Validation 1: Kiểm tra channel là text channel
      if (!channel.isTextBased() || channel.type === ChannelType.DM) {
        const embed = createErrorEmbed(
          MESSAGES.ERRORS.NOT_FOUND_TICKET_CHANNEL
        );
        return message.reply({ embeds: [embed] });
      }

      // Validation 2: Kiểm tra channel thuộc danh mục ticket
      const config = await getTicketConfig(message.guild.id);
      if (!config) {
        const embed = createErrorEmbed(MESSAGES.ERRORS.NOT_SETUP);
        return message.reply({ embeds: [embed] });
      }

      const categoryId = channel.parentId;
      const isReportCategory =
        categoryId && categoryId === config.reportCategoryId;
      const isFeedbackCategory =
        categoryId && categoryId === config.feedbackCategoryId;

      if (!isReportCategory && !isFeedbackCategory) {
        const embed = createErrorEmbed(
          MESSAGES.ERRORS.NOT_FOUND_TICKET_CHANNEL
        );
        return message.reply({ embeds: [embed] });
      }

      // Validation 3: Lấy ticket từ channelId
      const ticket = await getTicketByChannelId(channel.id);
      if (!ticket) {
        const embed = createErrorEmbed(MESSAGES.ERRORS.NOT_FOUND_TICKET);
        return message.reply({ embeds: [embed] });
      }

      // Validation 4: Kiểm tra ticket chưa đóng
      if (ticket.status === TICKET_STATUS.CLOSED) {
        const embed = createErrorEmbed(MESSAGES.ERRORS.TICKET_ALREADY_CLOSED);
        return message.reply({ embeds: [embed] });
      }

      // Parse note từ args (optional)
      const note = args.length > 0 ? args.join(' ') : null;

      // Update ticket
      ticket.status = TICKET_STATUS.CLOSED;
      ticket.closedAt = new Date();
      ticket.closedBy = message.author.id;
      ticket.note = note;
      await Ticket.updateOne({ _id: ticket._id }, ticket);

      // Delete channel
      await channel.delete().catch((err) => {
        console.error('❌ Lỗi xóa channel:', err);
      });
    } catch (error) {
      console.error('❌ Lỗi lệnh closeticket:', error);
      const errorEmbed = createErrorEmbed(MESSAGES.ERRORS.CANNOT_CLOSE_TICKET);
      await message.reply({ embeds: [errorEmbed] }).catch(() => {});
    }
  },
};
