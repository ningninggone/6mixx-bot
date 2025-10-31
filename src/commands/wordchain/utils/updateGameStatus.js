import { Guild } from '../../../database/models/Guild.js';

/**
 * Cập nhật kênh chơi game trong database
 * @param {string} guildId - Discord guild ID
 * @param {string} [channelId] - Channel ID để set (optional)
 */
export async function updateGameStatus(guildId, channelId = null) {
  if (!channelId) {
    // Không có channelId để update - không làm gì
    return;
  }

  const updateData = { 'wordChainConfig.playChannelId': channelId };
  return Guild.updateOne({ guildId }, { $set: updateData }, { upsert: true });
}
