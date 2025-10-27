import { WordChainGame } from '../../../database/models/WordChainGame.js';

/**
 * Xóa các game cũ chưa kết thúc
 * @param {string[]} channelIds - Danh sách channel IDs
 */
export async function deleteOldGames(channelIds) {
  if (!channelIds || channelIds.length === 0) return;

  return WordChainGame.deleteMany({
    channelId: { $in: channelIds },
    endedAt: null,
  });
}

