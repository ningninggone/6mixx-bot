import { Guild } from '../../../database/models/Guild.js';

/**
 * Cập nhật trạng thái game trong database
 * @param {string} guildId - Discord guild ID
 * @param {boolean} isPlaying - Trạng thái chơi
 * @param {string} [channelId] - Channel ID (optional)
 */
export async function updateGameStatus(guildId, isPlaying, channelId = null) {
  const updateData = { 'wordChainConfig.isPlaying': isPlaying };

  if (channelId) {
    updateData['wordChainConfig.playChannelId'] = channelId;
  }

  return Guild.updateOne({ guildId }, { $set: updateData }, { upsert: true });
}

