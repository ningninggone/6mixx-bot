import {
  getCachedGuild,
  invalidateGuildCache,
} from '../../../utils/cacheManager.js';

/**
 * Lấy stat config từ guild cache tập trung
 * @param {string} guildId - Discord guild ID
 * @returns {Promise<Object|null>} Stat config hoặc null
 */
export async function getStatConfig(guildId) {
  const guild = await getCachedGuild(guildId);
  return guild?.statConfig || null;
}

/**
 * Invalidate cache khi config thay đổi
 * @param {string} guildId - Discord guild ID
 */
export function invalidateStatCache(guildId) {
  invalidateGuildCache(guildId);
}

/**
 * Clear toàn bộ stat cache (ủy quyền cho cache tổng)
 */
export function clearStatCache() {
  // no-op: dùng clearAllCache trong cacheManager khi cần
}
