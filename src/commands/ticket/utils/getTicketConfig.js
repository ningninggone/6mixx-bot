import { Guild } from '../../../database/models/Guild.js';

// In-memory cache cho ticket configs
const ticketConfigCache = new Map();

/**
 * Lấy ticket config với cache
 * @param {string} guildId - Discord guild ID
 * @returns {Promise<Object|null>} Ticket config hoặc null
 */
export async function getTicketConfig(guildId) {
  // Kiểm tra cache trước
  if (ticketConfigCache.has(guildId)) {
    return ticketConfigCache.get(guildId);
  }

  // Nếu chưa có, query DB và cache lại
  const guild = await Guild.findOne(
    { guildId },
    'ticketConfig'
  ).lean();
  const config = guild?.ticketConfig || null;

  // Cache kết quả
  if (config) {
    ticketConfigCache.set(guildId, config);
  }

  return config;
}

/**
 * Invalidate cache khi config thay đổi
 * @param {string} guildId - Discord guild ID
 */
export function invalidateTicketCache(guildId) {
  ticketConfigCache.delete(guildId);
}

/**
 * Clear toàn bộ ticket cache
 */
export function clearTicketCache() {
  ticketConfigCache.clear();
}

