import { Guild } from '../database/models/Guild.js';

// In-memory cache
const guildCache = new Map(); // guildId -> { data: subset, lastLoadedAt: number }

// Projection tập trung cho getCachedGuild
const GUILD_PROJECTION =
  'logConfig onlyMediaConfig wordChainConfig statConfig confessionConfig ticketConfig werewolfConfig greetConfig pinConfig tempVoiceConfig';

function nowTs() {
  return Date.now();
}

function cloneArray(arr) {
  return Array.isArray(arr) ? arr.slice() : arr;
}

/**
 * Lấy guild config với cache
 * @param {string} guildId - Discord guild ID
 * @returns {Promise<Object|null>}
 */
// Legacy getCachedGuildConfig removed (use getCachedGuild instead)

/**
 * Lấy channelId log tin nhắn với cache
 * @param {string} guildId
 * @returns {Promise<string|null>}
 */
// DEPRECATED: use commands/log/utils/getLogConfig
export async function getCachedMessageLogChannelId(guildId) {
  const cached = guildCache.get(guildId);
  if (cached) return cached.data?.logConfig?.message?.channelId ?? null;
  const guild = await Guild.findOne({ guildId }, GUILD_PROJECTION).lean();
  const data = guild || {
    logConfig: {},
    onlyMediaConfig: {},
    wordChainConfig: {},
  };
  guildCache.set(guildId, { data, lastLoadedAt: nowTs() });
  return data?.logConfig?.message?.channelId ?? null;
}

/**
 * Lấy channelId log moderation với cache
 * @param {string} guildId
 * @returns {Promise<string|null>}
 */
// DEPRECATED: use commands/log/utils/getLogConfig
export async function getCachedModerationLogChannelId(guildId) {
  const cached = guildCache.get(guildId);
  if (cached) return cached.data?.logConfig?.moderation?.channelId ?? null;
  const guild = await Guild.findOne({ guildId }, GUILD_PROJECTION).lean();
  const data = guild || {
    logConfig: {},
    onlyMediaConfig: {},
    wordChainConfig: {},
  };
  guildCache.set(guildId, { data, lastLoadedAt: nowTs() });
  return data?.logConfig?.moderation?.channelId ?? null;
}

/**
 * Lấy danh sách kênh nguồn cho message log
 * @param {string} guildId
 * @returns {Promise<string[]|null>}
 */
// DEPRECATED: use commands/log/utils/getLogConfig
export async function getCachedMessageLogSourceChannelIds(guildId) {
  const cached = guildCache.get(guildId);
  if (cached)
    return cloneArray(
      cached.data?.logConfig?.message?.sourceChannelIds ?? null
    );
  const guild = await Guild.findOne({ guildId }, GUILD_PROJECTION).lean();
  const data = guild || {
    logConfig: {},
    onlyMediaConfig: {},
    wordChainConfig: {},
  };
  guildCache.set(guildId, { data, lastLoadedAt: nowTs() });
  return cloneArray(data?.logConfig?.message?.sourceChannelIds ?? null);
}

/**
 * Lấy danh sách kênh nguồn cho moderation log
 * @param {string} guildId
 * @returns {Promise<string[]|null>}
 */
// DEPRECATED: use commands/log/utils/getLogConfig
export async function getCachedModerationLogSourceChannelIds(guildId) {
  const cached = guildCache.get(guildId);
  if (cached)
    return cloneArray(
      cached.data?.logConfig?.moderation?.sourceChannelIds ?? null
    );
  const guild = await Guild.findOne({ guildId }, GUILD_PROJECTION).lean();
  const data = guild || {
    logConfig: {},
    onlyMediaConfig: {},
    wordChainConfig: {},
  };
  guildCache.set(guildId, { data, lastLoadedAt: nowTs() });
  return cloneArray(data?.logConfig?.moderation?.sourceChannelIds ?? null);
}

/**
 * Cập nhật cache ngay sau khi set config
 */
// DEPRECATED: prefer invalidateGuildCache after DB update
export function setCachedMessageLogChannelId(guildId, channelId) {
  const entry = guildCache.get(guildId) || { data: { logConfig: {} } };
  const data = entry.data;
  const next = {
    ...data,
    logConfig: {
      ...(data.logConfig || {}),
      message: {
        ...(data.logConfig?.message || {}),
        channelId,
      },
    },
  };
  guildCache.set(guildId, {
    data: next,
    lastLoadedAt: entry.lastLoadedAt ?? nowTs(),
  });
}

// DEPRECATED: prefer invalidateGuildCache after DB update
export function setCachedModerationLogChannelId(guildId, channelId) {
  const entry = guildCache.get(guildId) || { data: { logConfig: {} } };
  const data = entry.data;
  const next = {
    ...data,
    logConfig: {
      ...(data.logConfig || {}),
      moderation: {
        ...(data.logConfig?.moderation || {}),
        channelId,
      },
    },
  };
  guildCache.set(guildId, {
    data: next,
    lastLoadedAt: entry.lastLoadedAt ?? nowTs(),
  });
}

// DEPRECATED: prefer invalidateGuildCache after DB update
export function setCachedMessageLogSourceChannelIds(guildId, list) {
  const entry = guildCache.get(guildId) || { data: { logConfig: {} } };
  const data = entry.data;
  const next = {
    ...data,
    logConfig: {
      ...(data.logConfig || {}),
      message: {
        ...(data.logConfig?.message || {}),
        sourceChannelIds: Array.isArray(list) ? list.slice() : null,
      },
    },
  };
  guildCache.set(guildId, {
    data: next,
    lastLoadedAt: entry.lastLoadedAt ?? nowTs(),
  });
}

// DEPRECATED: prefer invalidateGuildCache after DB update
export function setCachedModerationLogSourceChannelIds(guildId, list) {
  const entry = guildCache.get(guildId) || { data: { logConfig: {} } };
  const data = entry.data;
  const next = {
    ...data,
    logConfig: {
      ...(data.logConfig || {}),
      moderation: {
        ...(data.logConfig?.moderation || {}),
        sourceChannelIds: Array.isArray(list) ? list.slice() : null,
      },
    },
  };
  guildCache.set(guildId, {
    data: next,
    lastLoadedAt: entry.lastLoadedAt ?? nowTs(),
  });
}

/**
 * Invalidate cache khi config thay đổi
 * @param {string} guildId - Discord guild ID
 */
export function invalidateGuildCache(guildId) {
  guildCache.delete(guildId);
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
  guildCache.clear();
}

/**
 * Lấy stats cache
 */
export function getCacheStats() {
  return {
    guildEntries: guildCache.size,
  };
}

/**
 * API công khai: lấy toàn bộ guild đã cache (subset)
 */
export async function getCachedGuild(guildId) {
  const cached = guildCache.get(guildId);
  if (cached) return cached.data;
  const guild = await Guild.findOne({ guildId }, GUILD_PROJECTION).lean();
  const data = guild || {
    logConfig: {},
    onlyMediaConfig: {},
    wordChainConfig: {},
  };
  guildCache.set(guildId, { data, lastLoadedAt: nowTs() });
  return data;
}

/**
 * Tùy chọn: refresh background (không dùng mặc định)
 */
export async function refreshGuildCache(guildId) {
  try {
    const guild = await Guild.findOne({ guildId }, GUILD_PROJECTION).lean();
    const data = guild || {
      logConfig: {},
      onlyMediaConfig: {},
      wordChainConfig: {},
    };
    guildCache.set(guildId, { data, lastLoadedAt: nowTs() });
    return true;
  } catch {
    return false;
  }
}
