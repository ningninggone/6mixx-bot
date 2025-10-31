import { Guild } from '../../../database/models/Guild.js';

// In-memory cache cho confession configs
const confessionConfigCache = new Map();

/**
 * Lấy confession config với cache
 * @param {string} guildId - Discord guild ID
 * @returns {Promise<Object|null>} Confession config hoặc null
 */
export async function getConfessionConfig(guildId) {
  // Kiểm tra cache trước
  if (confessionConfigCache.has(guildId)) {
    return confessionConfigCache.get(guildId);
  }

  // Nếu chưa có, query DB và cache lại
  const guild = await Guild.findOne(
    { guildId },
    'confessionConfig'
  ).lean();
  const config = guild?.confessionConfig || null;

  // Cache kết quả
  if (config) {
    confessionConfigCache.set(guildId, config);
  }

  return config;
}

/**
 * Invalidate cache khi config thay đổi
 * @param {string} guildId - Discord guild ID
 */
export function invalidateConfessionCache(guildId) {
  confessionConfigCache.delete(guildId);
}

/**
 * Clear toàn bộ confession cache
 */
export function clearConfessionCache() {
  confessionConfigCache.clear();
}

