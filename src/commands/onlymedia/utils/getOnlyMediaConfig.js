import { Guild } from '../../../database/models/Guild.js';

// In-memory cache cho onlyMedia configs
const onlyMediaConfigCache = new Map();

/**
 * Lấy onlyMedia config với cache
 * @param {string} guildId - Discord guild ID
 * @returns {Promise<Object|null>} OnlyMedia config hoặc null
 */
export async function getOnlyMediaConfig(guildId) {
  // Kiểm tra cache trước
  if (onlyMediaConfigCache.has(guildId)) {
    return onlyMediaConfigCache.get(guildId);
  }

  // Nếu chưa có, query DB và cache lại
  const guild = await Guild.findOne({ guildId }, 'onlyMediaConfig').lean();
  const config = guild?.onlyMediaConfig || null;

  // Cache kết quả
  if (config) {
    onlyMediaConfigCache.set(guildId, config);
  }

  return config;
}

/**
 * Invalidate cache khi config thay đổi
 * @param {string} guildId - Discord guild ID
 */
export function invalidateOnlyMediaCache(guildId) {
  onlyMediaConfigCache.delete(guildId);
}

/**
 * Clear toàn bộ onlyMedia cache
 */
export function clearOnlyMediaCache() {
  onlyMediaConfigCache.clear();
}
