import {
  getCachedGuild,
  invalidateGuildCache,
} from '../../../utils/cacheManager.js';

/**
 * Get message log channelId from unified guild cache
 */
export async function getMessageLogChannelId(guildId) {
  const guild = await getCachedGuild(guildId);
  return guild?.logConfig?.message?.channelId ?? null;
}

/**
 * Get message log source channelIds (array) from unified guild cache
 */
export async function getMessageLogSourceChannelIds(guildId) {
  const guild = await getCachedGuild(guildId);
  const list = guild?.logConfig?.message?.sourceChannelIds ?? null;
  return Array.isArray(list) ? list.slice() : list;
}

/**
 * Get moderation log channelId from unified guild cache
 */
export async function getModerationLogChannelId(guildId) {
  const guild = await getCachedGuild(guildId);
  return guild?.logConfig?.moderation?.channelId ?? null;
}

/**
 * Get moderation log source channelIds (array) from unified guild cache
 */
export async function getModerationLogSourceChannelIds(guildId) {
  const guild = await getCachedGuild(guildId);
  const list = guild?.logConfig?.moderation?.sourceChannelIds ?? null;
  return Array.isArray(list) ? list.slice() : list;
}

/**
 * Invalidate entire guild cache (use after DB updates)
 */
export function invalidateLogCache(guildId) {
  invalidateGuildCache(guildId);
}
