import {
  getCachedGuild,
  invalidateGuildCache,
} from '../../../utils/cacheManager.js';

/**
 * Lấy onlyMedia config từ guild cache tập trung
 * @param {string} guildId - Discord guild ID
 * @returns {Promise<Object|null>} OnlyMedia config hoặc null
 */
export async function getOnlyMediaConfig(guildId) {
  const guild = await getCachedGuild(guildId);
  return guild?.onlyMediaConfig || null;
}

/**
 * Invalidate cache khi config thay đổi
 * @param {string} guildId - Discord guild ID
 */
export function invalidateOnlyMediaCache(guildId) {
  invalidateGuildCache(guildId);
}

/**
 * Clear toàn bộ onlyMedia cache (ủy quyền cho cache tổng)
 * Gọi clearAllCache() ở cacheManager nếu cần toàn cục
 */
export function clearOnlyMediaCache() {
  // no-op: dùng clearAllCache trong cacheManager khi cần
}
