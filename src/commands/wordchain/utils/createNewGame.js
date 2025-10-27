import { WordChainGame } from '../../../database/models/WordChainGame.js';

/**
 * Tạo game mới
 * @param {string} channelId - Channel ID
 * @param {string} startWord - Từ bắt đầu
 * @param {Object} author - Discord user object
 * @returns {WordChainGame} Game instance
 */
export function createNewGame(channelId, startWord, author) {
  return new WordChainGame({
    channelId,
    startWord,
    currentWord: startWord,
    lastPlayer: {
      userId: author.id,
      username: author.username,
    },
    usedWords: [startWord],
    players: [
      {
        userId: author.id,
        username: author.username,
        wordsCount: 1,
      },
    ],
    startedAt: Date.now(),
    endedAt: null,
  });
}
