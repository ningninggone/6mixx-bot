import { getCachedGuild, invalidateGuildCache } from '../../../utils/cacheManager.js';

/**
 * Lấy ticket config từ guild cache tập trung
 * @param {string} guildId - Discord guild ID
 * @returns {Promise<Object|null>} Ticket config hoặc null
 */
export async function getTicketConfig(guildId) {
  const guild = await getCachedGuild(guildId);
  return guild?.ticketConfig || null;
}

/**
 * Invalidate cache khi config thay đổi
 * @param {string} guildId - Discord guild ID
 */
export function invalidateTicketCache(guildId) {
  invalidateGuildCache(guildId);
}

/**
 * Clear toàn bộ ticket cache (ủy quyền cho cache tổng)
 */
export function clearTicketCache() {
  // no-op: dùng clearAllCache trong cacheManager khi cần
}

