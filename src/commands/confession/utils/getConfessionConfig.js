import { getCachedGuild, invalidateGuildCache } from '../../../utils/cacheManager.js';

/**
 * Lấy confession config từ guild cache tập trung
 * @param {string} guildId - Discord guild ID
 * @returns {Promise<Object|null>} Confession config hoặc null
 */
export async function getConfessionConfig(guildId) {
  const guild = await getCachedGuild(guildId);
  return guild?.confessionConfig || null;
}

/**
 * Invalidate cache khi config thay đổi
 * @param {string} guildId - Discord guild ID
 */
export function invalidateConfessionCache(guildId) {
  invalidateGuildCache(guildId);
}

/**
 * Clear toàn bộ confession cache (ủy quyền cho cache tổng)
 */
export function clearConfessionCache() {
  // no-op: dùng clearAllCache trong cacheManager khi cần
}

