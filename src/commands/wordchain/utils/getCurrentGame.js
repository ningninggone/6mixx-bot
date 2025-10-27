import { WordChainGame } from '../../../database/models/WordChainGame.js';

/**
 * Lấy game hiện tại đang chơi trong channel
 * @param {string} channelId - Channel ID
 * @returns {Promise<Object|null>} Game object hoặc null
 */
export async function getCurrentGame(channelId) {
  return WordChainGame.findOne({
    channelId,
    endedAt: null,
  }).lean();
}

