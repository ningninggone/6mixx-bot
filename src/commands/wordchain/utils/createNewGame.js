import { WordChainGame } from '../../../database/models/WordChainGame.js';

/**
 * Tạo game mới (từ lệnh wcstart hoặc wcreset)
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

/**
 * Tạo game mới tự động (sau khi game cũ kết thúc)
 * @param {string} channelId - Channel ID
 * @param {string} startWord - Từ bắt đầu
 * @returns {WordChainGame} Game instance
 */
export function createAutoGame(channelId, startWord) {
  return new WordChainGame({
    channelId,
    startWord,
    currentWord: startWord,
    lastPlayer: null,
    usedWords: [startWord],
    players: [],
    startedAt: Date.now(),
    endedAt: null,
  });
}
