import { Ticket } from '../../../database/models/Ticket.js';
import { getStatusText, VALIDATION, TICKET_STATUS, FILTERS } from '../../../config/ticket.js';

/**
 * Lấy ticket từ DB với optional status filter
 * @param {string} guildId - Discord guild ID
 * @param {number} ticketId - Ticket ID
 * @param {string|string[]|null} statusFilter - Status filter (single string, array, hoặc null)
 * @param {boolean} lean - Use .lean() để return plain object
 * @returns {Promise<Object|null>} Ticket object hoặc null
 */
export async function getTicketById(
  guildId,
  ticketId,
  statusFilter = null,
  lean = false
) {
  const query = { guildId, ticketId };

  // Add status filter nếu có
  if (statusFilter) {
    if (Array.isArray(statusFilter)) {
      query.status = { $in: statusFilter };
    } else {
      query.status = statusFilter;
    }
  }

  let ticketQuery = Ticket.findOne(query);

  if (lean) {
    ticketQuery = ticketQuery.lean();
  }

  return await ticketQuery;
}

/**
 * Lấy ticket từ channelId
 * @param {string} channelId - Discord channel ID
 * @returns {Promise<Object|null>} Ticket object hoặc null
 */
export async function getTicketByChannelId(channelId) {
  return await Ticket.findOne({ channelId }).lean();
}

/**
 * Format thời gian cho hiển thị
 * @param {Date} date - Date object
 * @returns {string} Formatted date string
 */
function formatDateTime(date) {
  if (!date) return 'Không xác định';

  const now = new Date();
  const ticketDate = new Date(date);
  const diffTime = now - ticketDate;
  const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

  // Format giờ và phút (12h format)
  const hours24 = ticketDate.getHours();
  const minutes = ticketDate.getMinutes();
  const hours12 = hours24 === 0 ? 12 : hours24 > 12 ? hours24 - 12 : hours24;
  const formattedTime = `${hours12}:${minutes.toString().padStart(2, '0')}`;
  const period = hours24 >= 12 ? 'CH' : 'SA';
  const displayTime = `${formattedTime} ${period}`;

  if (diffDays === 0) {
    return `Hôm nay lúc ${displayTime}`;
  } else if (diffDays === 1) {
    return `Hôm qua lúc ${displayTime}`;
  } else {
    // Format ngày/tháng/năm
    const day = ticketDate.getDate().toString().padStart(2, '0');
    const month = (ticketDate.getMonth() + 1).toString().padStart(2, '0');
    const year = ticketDate.getFullYear();
    return `Ngày ${day}/${month}/${year} lúc ${displayTime}`;
  }
}

/**
 * Tạo field cho ticket trong list embed
 * @param {Object} ticket - Ticket object
 * @returns {Object} Embed field object
 */
export function createTicketListField(ticket) {
  const statusText = getStatusText(ticket.status);
  const typeText = ticket.type === 'report' ? 'Báo cáo' : 'Góp ý';
  const createdAt = formatDateTime(ticket.createdAt);
  const closedAt = ticket.closedAt ? formatDateTime(ticket.closedAt) : 'Chưa đóng';
  const note = ticket.note || 'Không có';

  return {
    name: `Ticket #${ticket.ticketId} - ${typeText} - ${statusText}`,
    value: `**Tác giả:** ${ticket.authorName}\n**Ngày gửi:** ${createdAt}\n**Ngày đóng:** ${closedAt}\n**Ghi chú:** ${note}`,
    inline: false,
  };
}

/**
 * Build MongoDB query cho tickets với filter
 * @param {string} guildId - Discord guild ID
 * @param {string} type - Ticket type ('report' hoặc 'feedback')
 * @param {string} filter - Filter type ('all', 'open', 'closed')
 * @returns {Object} MongoDB query object
 */
export function buildTicketQuery(guildId, type, filter) {
  const query = { guildId, type };

  if (filter && filter !== FILTERS.ALL) {
    query.status = filter;
  }

  return query;
}

/**
 * Validate và parse page number từ arguments hoặc default
 * @param {string[]} args - Command arguments
 * @param {number} defaultPage - Default page (default: 1)
 * @returns {number} Page number
 */
export function parsePageNumber(args, defaultPage = 1) {
  if (!args || args.length === 0) {
    return defaultPage;
  }

  const page = parseInt(args[0], 10);
  return isNaN(page) || page < 1 ? defaultPage : page;
}

/**
 * Parse filter từ arguments hoặc default
 * @param {string[]} args - Command arguments
 * @param {string} defaultFilter - Default filter (default: 'all')
 * @returns {string} Filter string
 */
export function parseFilter(args, defaultFilter = FILTERS.ALL) {
  if (!args || args.length < 2) {
    return defaultFilter;
  }

  const filter = args[1];
  const validFilters = [FILTERS.ALL, FILTERS.OPEN, FILTERS.CLOSED];
  return validFilters.includes(filter) ? filter : defaultFilter;
}

// Re-export status helpers từ constants để dễ dùng
export { getStatusText, VALIDATION, TICKET_STATUS, FILTERS };

