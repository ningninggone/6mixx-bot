import { Ticket } from '../../../database/models/Ticket.js';

/**
 * Lấy ticketId tiếp theo với global numbering
 * @param {string} guildId - Discord guild ID
 * @returns {Promise<number>} Ticket ID tiếp theo (bắt đầu từ 1)
 */
export async function getNextTicketId(guildId) {
  // Tìm ticket có ID cao nhất trong guild này
  const lastTicket = await Ticket.findOne({ guildId })
    .sort({ ticketId: -1 })
    .select('ticketId')
    .lean();

  // Nếu chưa có ticket nào, bắt đầu từ 1
  if (!lastTicket) {
    return 1;
  }

  // Return ID tiếp theo
  return lastTicket.ticketId + 1;
}

