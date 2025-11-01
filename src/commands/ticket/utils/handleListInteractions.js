import { MessageFlags } from 'discord.js';
import { Ticket } from '../../../database/models/Ticket.js';
import {
  createErrorEmbed,
  createInfoEmbed,
  createWarningEmbed,
} from '../../../utils/createEmbed.js';
import {
  VALIDATION,
  FILTERS,
  getStatusText,
  TICKET_TYPE,
} from '../../../config/ticket.js';
import {
  buildTicketQuery,
  createTicketListField,
} from './ticketHelpers.js';
import {
  createNavigationButtons,
  createFilterButtons,
} from './buttonFactories.js';
import { MESSAGES } from '../../../messages/ticket.js';

/**
 * Determine ticket type from button customId context
 * @param {string} customId - Button customId
 * @returns {string} 'report' or 'feedback'
 */
function getTicketTypeFromContext(customId) {
  // Check if this is from reportlist or feedbacklist by checking message content or embed title
  // For simplicity, we'll store type in customId or check embed title
  return null; // Will be determined from message content
}

/**
 * Handle pagination và filter buttons cho reportlist/feedbacklist
 * @param {Object} interaction - Discord button interaction
 * @param {string} ticketType - 'report' or 'feedback'
 */
export async function handleListInteractions(interaction, ticketType) {
  try {
    const { customId, user, guild, message } = interaction;

    // Determine ticket type from embed title
    const embedTitle = message.embeds[0]?.title || '';
    const type =
      ticketType ||
      (embedTitle.includes('BÁO CÁO') ? TICKET_TYPE.REPORT : TICKET_TYPE.FEEDBACK);

    // Parse customId: ticket_list_{action}_{filter}_{userId} hoặc ticket_filter_{filter}_{userId}
    const parts = customId.split('_');
    if (parts.length < 4) return;

    const buttonType = parts[1]; // 'list' hoặc 'filter'
    const actionOrFilter = parts[2]; // 'first', 'prev', 'next', 'last' hoặc filter value

    let filter = FILTERS.ALL;
    let userId = '';

    if (buttonType === 'filter') {
      // Filter button: ticket_filter_{filter}_{userId}
      filter = actionOrFilter;
      userId = parts[3];
    } else {
      // List button: ticket_list_{action}_{filter}_{userId}
      filter = parts[3];
      userId = parts[4];
    }

    // Kiểm tra user ID khớp
    if (user.id !== userId) {
      const errorEmbed = createErrorEmbed(
        MESSAGES.ERRORS.NOT_AUTHORIZED_COMMAND
      );
      await interaction.reply({
        embeds: [errorEmbed],
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    // Xác định page hiện tại
    let currentPage = 1;

    if (buttonType === 'filter') {
      // Reset về trang 1 khi filter
      currentPage = 1;
    } else {
      // Lấy page hiện tại từ footer của embed
      const footerText = message.embeds[0]?.footer?.text || '';
      const pageMatch = footerText.match(/Trang (\d+)\//);
      if (pageMatch) {
        currentPage = parseInt(pageMatch[1], 10);
      }

      // Calculate page mới
      if (actionOrFilter === 'first') {
        currentPage = 1;
      } else if (actionOrFilter === 'prev') {
        currentPage = Math.max(1, currentPage - 1);
      } else if (actionOrFilter === 'next') {
        currentPage = currentPage + 1;
      } else if (actionOrFilter === 'last') {
        // Sẽ tính sau khi có totalPages
      }
    }

    // Build query
    const query = buildTicketQuery(guild.id, type, filter);

    // Count total
    const total = await Ticket.countDocuments(query);
    const totalPages = Math.ceil(total / VALIDATION.ITEMS_PER_PAGE);

    if (total === 0) {
      // Vẫn giữ filter buttons để user có thể chuyển filter khác
      const listTitle =
        type === TICKET_TYPE.REPORT
          ? MESSAGES.INFO.LIST_TITLE_REPORT
          : MESSAGES.INFO.LIST_TITLE_FEEDBACK;
      const embed = createWarningEmbed({
        title: listTitle,
        description: MESSAGES.WARNINGS.NO_TICKETS_FILTER.description,
      });
      const filterRow = createFilterButtons(filter, userId);
      await interaction.update({
        embeds: [embed],
        components: [filterRow],
      });
      return;
    }

    // Nếu là 'last', set currentPage = totalPages
    if (buttonType === 'list' && actionOrFilter === 'last') {
      currentPage = totalPages;
    }

    // Validate page
    if (currentPage > totalPages) {
      currentPage = totalPages;
    }
    if (currentPage < 1) {
      currentPage = 1;
    }

    // Query tickets với pagination
    const skip = (currentPage - 1) * VALIDATION.ITEMS_PER_PAGE;
    const tickets = await Ticket.find(query)
      .sort({ ticketId: -1 })
      .skip(skip)
      .limit(VALIDATION.ITEMS_PER_PAGE)
      .lean();

    // Build embed
    const listTitle =
      type === TICKET_TYPE.REPORT
        ? MESSAGES.INFO.LIST_TITLE_REPORT
        : MESSAGES.INFO.LIST_TITLE_FEEDBACK;
    const embed = createInfoEmbed({
      title: listTitle,
      fields: [],
      footer: {
        text: `Trang ${currentPage}/${totalPages} | Tổng: ${total} ticket${
          filter !== FILTERS.ALL ? ` (${getStatusText(filter)})` : ''
        }`,
      },
      hasTimestamp: true,
    });

    // Add fields cho mỗi ticket
    const fields = tickets.map(createTicketListField);
    embed.addFields(fields);

    // Tạo buttons navigation và filter
    const navRow = createNavigationButtons(
      filter,
      userId,
      currentPage,
      totalPages
    );
    const filterRow = createFilterButtons(filter, userId);

    await interaction.update({
      embeds: [embed],
      components: [navRow, filterRow],
    });
  } catch (error) {
    console.error('❌ Lỗi handleListInteractions:', error);
    if (!interaction.replied && !interaction.deferred) {
      const errorEmbed = createErrorEmbed(MESSAGES.ERRORS.CANNOT_UPDATE_LIST);
      await interaction
        .reply({ embeds: [errorEmbed], flags: MessageFlags.Ephemeral })
        .catch(() => {});
    } else {
      const errorEmbed = createErrorEmbed(
        MESSAGES.ERRORS.CANNOT_UPDATE_LIST
      );
      await interaction
        .followUp({
          embeds: [errorEmbed],
          flags: MessageFlags.Ephemeral,
        })
        .catch(() => {});
    }
  }
}

