import { Guild } from '../database/models/Guild.js';

// In-memory cache
const guildConfigCache = new Map(); // wordChainConfig only (legacy)
const guildCache = new Map(); // guildId -> lean subset { logConfig, onlyMediaConfig, wordChainConfig, ... }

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
 * Lấy channelId log tin nhắn với cache
 * @param {string} guildId
 * @returns {Promise<string|null>}
 */
export async function getCachedMessageLogChannelId(guildId) {
  const cached = guildCache.get(guildId);
  if (cached) return cached?.logConfig?.message?.channelId ?? null;
  const guild = await Guild.findOne(
    { guildId },
    'logConfig onlyMediaConfig wordChainConfig statConfig confessionConfig ticketConfig werewolfConfig'
  ).lean();
  const data = guild || {
    logConfig: {},
    onlyMediaConfig: {},
    wordChainConfig: {},
  };
  guildCache.set(guildId, data);
  return data?.logConfig?.message?.channelId ?? null;
}

/**
 * Lấy channelId log moderation với cache
 * @param {string} guildId
 * @returns {Promise<string|null>}
 */
export async function getCachedModerationLogChannelId(guildId) {
  const cached = guildCache.get(guildId);
  if (cached) return cached?.logConfig?.moderation?.channelId ?? null;
  const guild = await Guild.findOne(
    { guildId },
    'logConfig onlyMediaConfig wordChainConfig statConfig confessionConfig ticketConfig werewolfConfig'
  ).lean();
  const data = guild || {
    logConfig: {},
    onlyMediaConfig: {},
    wordChainConfig: {},
  };
  guildCache.set(guildId, data);
  return data?.logConfig?.moderation?.channelId ?? null;
}

/**
 * Lấy danh sách kênh nguồn cho message log
 * @param {string} guildId
 * @returns {Promise<string[]|null>}
 */
export async function getCachedMessageLogSourceChannelIds(guildId) {
  const cached = guildCache.get(guildId);
  if (cached) return cached?.logConfig?.message?.sourceChannelIds ?? null;
  const guild = await Guild.findOne(
    { guildId },
    'logConfig onlyMediaConfig wordChainConfig statConfig confessionConfig ticketConfig werewolfConfig'
  ).lean();
  const data = guild || {
    logConfig: {},
    onlyMediaConfig: {},
    wordChainConfig: {},
  };
  guildCache.set(guildId, data);
  return data?.logConfig?.message?.sourceChannelIds ?? null;
}

/**
 * Lấy danh sách kênh nguồn cho moderation log
 * @param {string} guildId
 * @returns {Promise<string[]|null>}
 */
export async function getCachedModerationLogSourceChannelIds(guildId) {
  const cached = guildCache.get(guildId);
  if (cached) return cached?.logConfig?.moderation?.sourceChannelIds ?? null;
  const guild = await Guild.findOne(
    { guildId },
    'logConfig onlyMediaConfig wordChainConfig statConfig confessionConfig ticketConfig werewolfConfig'
  ).lean();
  const data = guild || {
    logConfig: {},
    onlyMediaConfig: {},
    wordChainConfig: {},
  };
  guildCache.set(guildId, data);
  return data?.logConfig?.moderation?.sourceChannelIds ?? null;
}

/**
 * Cập nhật cache ngay sau khi set config
 */
export function setCachedMessageLogChannelId(guildId, channelId) {
  const g = guildCache.get(guildId) || {};
  const next = {
    ...g,
    logConfig: {
      ...(g.logConfig || {}),
      message: {
        ...(g.logConfig?.message || {}),
        channelId,
      },
    },
  };
  guildCache.set(guildId, next);
}

export function setCachedModerationLogChannelId(guildId, channelId) {
  const g = guildCache.get(guildId) || {};
  const next = {
    ...g,
    logConfig: {
      ...(g.logConfig || {}),
      moderation: {
        ...(g.logConfig?.moderation || {}),
        channelId,
      },
    },
  };
  guildCache.set(guildId, next);
}

export function setCachedMessageLogSourceChannelIds(guildId, list) {
  const g = guildCache.get(guildId) || {};
  const next = {
    ...g,
    logConfig: {
      ...(g.logConfig || {}),
      message: {
        ...(g.logConfig?.message || {}),
        sourceChannelIds: Array.isArray(list) ? list : null,
      },
    },
  };
  guildCache.set(guildId, next);
}

export function setCachedModerationLogSourceChannelIds(guildId, list) {
  const g = guildCache.get(guildId) || {};
  const next = {
    ...g,
    logConfig: {
      ...(g.logConfig || {}),
      moderation: {
        ...(g.logConfig?.moderation || {}),
        sourceChannelIds: Array.isArray(list) ? list : null,
      },
    },
  };
  guildCache.set(guildId, next);
}

/**
 * Invalidate cache khi config thay đổi
 * @param {string} guildId - Discord guild ID
 */
export function invalidateGuildCache(guildId) {
  guildConfigCache.delete(guildId);
}

export function invalidateMessageLogCache(guildId) {
  guildCache.delete(guildId);
}

export function invalidateModerationLogCache(guildId) {
  guildCache.delete(guildId);
}

/**
 * Clear toàn bộ cache
 */
export function clearAllCache() {
  guildConfigCache.clear();
  guildCache.clear();
}

/**
 * Lấy stats cache
 */
export function getCacheStats() {
  return {
    legacyGuildConfigs: guildConfigCache.size,
    guildEntries: guildCache.size,
  };
}
