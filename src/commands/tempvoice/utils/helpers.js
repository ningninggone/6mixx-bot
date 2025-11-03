import {
  getCachedGuild,
  invalidateGuildCache,
} from '../../../utils/cacheManager.js';
import { Guild } from '../../../database/models/Guild.js';
import { TempVoice } from '../../../database/models/TempVoice.js';

/**
 * Lấy tempVoiceConfig từ cache
 */
export async function getTempConfig(guildId) {
  const guild = await getCachedGuild(guildId);
  return guild?.tempVoiceConfig || { lobbyChannelId: null, categoryId: null };
}

/**
 * Set tempVoiceConfig (atomic)
 */
export async function setTempConfig(guildId, lobbyChannelId, categoryId) {
  await Guild.findOneAndUpdate(
    { guildId },
    { $set: { tempVoiceConfig: { lobbyChannelId, categoryId } } },
    { upsert: true }
  );
  invalidateGuildCache(guildId);
}

/**
 * Lấy TempVoice theo channelId
 */
export async function getTempVoiceByChannelId(channelId) {
  return await TempVoice.findOne({ channelId });
}

/**
 * Lấy TempVoice theo ownerId (1 owner có tối đa 1 phòng tại 1 thời điểm)
 */
export async function getTempVoiceByOwner(guildId, ownerId) {
  return await TempVoice.findOne({ guildId, ownerId });
}

/**
 * Khẳng định user là owner của channel hiện tại
 */
export async function assertOwnerOrThrow(guildId, member, channelId) {
  const tv = await getTempVoiceByChannelId(channelId);
  if (!tv) throw new Error('NOT_OWNER');
  if (tv.ownerId !== member.id) throw new Error('NOT_OWNER');
  return tv;
}
