import { getCachedGuild } from '../../../utils/cacheManager.js';
import { COIN_CONFIG } from '../../../config/coin.js';

/**
 * Lấy coin config từ cache/DB
 * @param {string} guildId - Discord guild ID
 * @returns {Promise<Object>} Coin config object
 */
export async function getCoinConfig(guildId) {
  const guildData = await getCachedGuild(guildId);
  return guildData?.coinConfig || {
    excludedChannelIds: [],
    excludedRoleIds: [],
    specialChannelIds: [],
    lastAwardAt: null
  };
}

/**
 * Kiểm tra xem channel có bị exclude không
 * @param {string} channelId - Discord channel ID
 * @param {Object} config - Coin config object
 * @returns {boolean} True nếu channel bị exclude
 */
export function isChannelExcluded(channelId, config) {
  if (!config?.excludedChannelIds || !Array.isArray(config.excludedChannelIds)) {
    return false;
  }
  return config.excludedChannelIds.includes(channelId);
}

/**
 * Kiểm tra xem user có bị exclude dựa trên role không
 * @param {Object} member - Discord GuildMember object
 * @param {Object} config - Coin config object
 * @returns {boolean} True nếu user bị exclude
 */
export function isUserExcluded(member, config) {
  if (!config?.excludedRoleIds || !Array.isArray(config.excludedRoleIds)) {
    return false;
  }

  // Kiểm tra xem user có role nào trong excludedRoles không
  return member.roles.cache.some(role => config.excludedRoleIds.includes(role.id));
}

/**
 * Kiểm tra xem có thể award coin cho message này không
 * @param {Object} message - Discord Message object
 * @param {Object} config - Coin config object
 * @returns {boolean} True nếu có thể award coin
 */
export function canAwardCoinForMessage(message, config) {
  // Kiểm tra channel excluded
  if (isChannelExcluded(message.channel.id, config)) {
    return false;
  }

  // Kiểm tra user excluded (role)
  if (isUserExcluded(message.member, config)) {
    return false;
  }

  return true;
}

/**
 * Kiểm tra xem channel có phải special channel không
 * @param {string} channelId - Discord channel ID
 * @param {Object} config - Coin config object
 * @returns {boolean} True nếu là special channel
 */
export function isSpecialChannel(channelId, config) {
  if (!config?.specialChannelIds || !Array.isArray(config.specialChannelIds)) {
    return false;
  }
  return config.specialChannelIds.includes(channelId);
}

/**
 * Kiểm tra xem channel có phải premium channel không
 * @param {string} channelId - Discord channel ID
 * @returns {boolean} True nếu là premium channel
 */
export function isPremiumChannel(channelId) {
  return channelId === COIN_CONFIG.PREMIUM_CHANNEL_ID;
}

/**
 * Cập nhật excluded/special channels/roles
 * @param {string} guildId - Discord guild ID
 * @param {string} fieldName - Field name (excludedChannelIds, excludedRoleIds, specialChannelIds)
 * @param {string[]} ids - Array of IDs to add/remove
 * @param {string} action - 'add' hoặc 'remove'
 * @returns {Promise<Object>} Updated config
 */
export async function updateExcludedItems(guildId, fieldName, ids, action) {
  const config = await getCoinConfig(guildId);

  if (!config[fieldName] || !Array.isArray(config[fieldName])) {
    config[fieldName] = [];
  }

  if (action === 'add') {
    // Thêm IDs mới (loại bỏ duplicate)
    const newIds = ids.filter(id => !config[fieldName].includes(id));
    config[fieldName].push(...newIds);
  } else if (action === 'remove') {
    // Xóa IDs
    config[fieldName] = config[fieldName].filter(id => !ids.includes(id));
  }

  // Update database (sẽ invalidate cache)
  const { Guild } = await import('../../../database/models/Guild.js');
  await Guild.findOneAndUpdate(
    { guildId },
    { $set: { coinConfig: config } },
    { upsert: true, new: true }
  );

  // Invalidate cache để load lại
  const { invalidateGuildCache } = await import('../../../utils/cacheManager.js');
  invalidateGuildCache(guildId);

  return config;
}
