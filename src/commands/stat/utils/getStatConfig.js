import { Guild } from '../../../database/models/Guild.js';

// In-memory cache cho stat configs
const statConfigCache = new Map();

/**
 * Lấy stat config với cache
 * @param {string} guildId - Discord guild ID
 * @returns {Promise<Object|null>} Stat config hoặc null
 */
export async function getStatConfig(guildId) {
  // Kiểm tra cache trước
  if (statConfigCache.has(guildId)) {
    return statConfigCache.get(guildId);
  }

  // Nếu chưa có, query DB và cache lại
  const guild = await Guild.findOne({ guildId }, 'statConfig').lean();
  const config = guild?.statConfig || null;

  // Cache kết quả
  if (config) {
    statConfigCache.set(guildId, config);
  }

  return config;
}

/**
 * Invalidate cache khi config thay đổi
 * @param {string} guildId - Discord guild ID
 */
export function invalidateStatCache(guildId) {
  statConfigCache.delete(guildId);
}

/**
 * Clear toàn bộ stat cache
 */
export function clearStatCache() {
  statConfigCache.clear();
}
