import { Guild } from '../database/models/Guild.js';

// In-memory cache cho guild configs
const guildConfigCache = new Map();

/**
 * Lấy guild config với cache
 * @param {string} guildId - Discord guild ID
 * @returns {Promise<Object|null>}
 */
export async function getCachedGuildConfig(guildId) {
  // Kiểm tra cache trước
  if (guildConfigCache.has(guildId)) {
    return guildConfigCache.get(guildId);
  }

  // Nếu chưa có, query DB và cache lại
  const guild = await Guild.findOne({ guildId }, 'wordChainConfig').lean();
  const config = guild?.wordChainConfig || null;

  // Cache kết quả
  guildConfigCache.set(guildId, config);

  return config;
}

/**
 * Invalidate cache khi config thay đổi
 * @param {string} guildId - Discord guild ID
 */
export function invalidateGuildCache(guildId) {
  guildConfigCache.delete(guildId);
}

/**
 * Clear toàn bộ cache
 */
export function clearAllCache() {
  guildConfigCache.clear();
}

/**
 * Lấy stats cache
 */
export function getCacheStats() {
  return {
    guildConfigs: guildConfigCache.size,
  };
}
