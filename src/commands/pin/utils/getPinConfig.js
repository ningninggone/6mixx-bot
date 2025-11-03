import { Guild } from '../../../database/models/Guild.js';
import {
  getCachedGuild,
  invalidateGuildCache,
} from '../../../utils/cacheManager.js';

/**
 * Lấy toàn bộ pinConfig từ cache
 * @param {string} guildId
 */
export async function getPinConfig(guildId) {
  const guild = await getCachedGuild(guildId);
  return guild?.pinConfig ?? { channels: [] };
}

/**
 * Lấy entry của channel
 */
export async function getPinEntry(guildId, channelId) {
  const config = await getPinConfig(guildId);
  return config.channels?.find((c) => c.channelId === channelId) || null;
}

/**
 * Tạo hoặc cập nhật entry cho channel
 */
export async function upsertPinEntry(guildId, channelId, content, fields = {}) {
  const guild = await Guild.findOne({ guildId });
  const now = new Date();

  if (!guild) {
    const doc = new Guild({ guildId, pinConfig: { channels: [] } });
    doc.pinConfig.channels.push({
      channelId,
      content,
      isActive: true,
      lastMessageId: null,
      lastUpdatedAt: now,
      ...fields,
    });
    await doc.save();
    invalidateGuildCache(guildId);
    return { created: true };
  }

  if (!guild.pinConfig) guild.pinConfig = { channels: [] };
  if (!Array.isArray(guild.pinConfig.channels)) guild.pinConfig.channels = [];

  const idx = guild.pinConfig.channels.findIndex(
    (c) => c.channelId === channelId
  );
  if (idx === -1) {
    guild.pinConfig.channels.push({
      channelId,
      content,
      isActive: true,
      lastMessageId: null,
      lastUpdatedAt: now,
      ...fields,
    });
  } else {
    const current = guild.pinConfig.channels[idx];
    guild.pinConfig.channels[idx] = {
      ...current,
      content,
      lastUpdatedAt: now,
      ...(fields || {}),
    };
  }

  await guild.save();
  invalidateGuildCache(guildId);
  return { created: idx === -1 };
}

/**
 * Xóa entry của channel
 */
export async function removePinEntry(guildId, channelId) {
  const guild = await Guild.findOne({ guildId });
  if (!guild?.pinConfig?.channels) return false;
  const before = guild.pinConfig.channels.length;
  guild.pinConfig.channels = guild.pinConfig.channels.filter(
    (c) => c.channelId !== channelId
  );
  await guild.save();
  invalidateGuildCache(guildId);
  return guild.pinConfig.channels.length < before;
}

/**
 * Bật/tắt active cho channel
 */
export async function setPinActive(guildId, channelId, isActive) {
  const guild = await Guild.findOne({ guildId });
  if (!guild) return false;
  if (!guild.pinConfig) guild.pinConfig = { channels: [] };
  const idx = guild.pinConfig.channels.findIndex(
    (c) => c.channelId === channelId
  );
  if (idx === -1) return false;
  guild.pinConfig.channels[idx].isActive = isActive;
  await guild.save();
  invalidateGuildCache(guildId);
  return true;
}

/**
 * Cập nhật lastMessageId sau khi gửi
 */
export async function setLastMessageId(guildId, channelId, messageId) {
  const guild = await Guild.findOne({ guildId });
  if (!guild) return false;
  const idx =
    guild.pinConfig?.channels?.findIndex((c) => c.channelId === channelId) ??
    -1;
  if (idx === -1) return false;
  guild.pinConfig.channels[idx].lastMessageId = messageId;
  guild.pinConfig.channels[idx].lastUpdatedAt = new Date();
  await guild.save();
  invalidateGuildCache(guildId);
  return true;
}
