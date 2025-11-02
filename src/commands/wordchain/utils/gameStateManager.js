import { WordChainGame } from '../../../database/models/WordChainGame.js';

/**
 * Game state manager - quản lý state trong memory
 * Giảm DB queries bằng cách cache game state
 */

// In-memory game states
const activeGames = new Map();

// Lock queue để serialize message processing cho mỗi channel (tránh race condition)
const processingLocks = new Map();

/**
 * Load game từ DB vào cache
 * @param {string} channelId - Channel ID
 * @returns {Promise<Object|null>}
 */
export async function loadGameToCache(channelId) {
  const game = await WordChainGame.findOne({
    channelId,
    endedAt: null,
  }).lean();

  if (game) {
    // Convert _id to string để serialize được
    const gameState = {
      ...game,
      _id: game._id.toString(),
    };
    activeGames.set(channelId, gameState);
    return gameState;
  }

  return null;
}

/**
 * Lấy game state từ cache (không query DB)
 * @param {string} channelId - Channel ID
 * @returns {Object|null}
 */
export function getCachedGame(channelId) {
  return activeGames.get(channelId) || null;
}

/**
 * Lấy hoặc load game (query DB nếu chưa có cache)
 * @param {string} channelId - Channel ID
 * @returns {Promise<Object|null>}
 */
export async function getOrLoadGame(channelId) {
  // Kiểm tra cache trước
  let game = getCachedGame(channelId);
  if (game) return game;

  // Nếu chưa có, load từ DB
  return await loadGameToCache(channelId);
}

/**
 * Cập nhật game state trong cache và DB
 * @param {string} channelId - Channel ID
 * @param {Object} updates - Updates object
 * @param {boolean} saveToDb - Save ngay vào DB hay chờ batch
 */
export async function updateGameState(channelId, updates, saveToDb = false) {
  const game = getCachedGame(channelId);
  if (!game) return;

  // Update cache
  Object.assign(game, updates);

  // Save vào DB nếu cần
  if (saveToDb) {
    await WordChainGame.updateOne(
      { channelId, endedAt: null },
      { $set: updates }
    );
  }
}

/**
 * Thêm từ mới vào game
 * @param {string} channelId - Channel ID
 * @param {string} word - Từ mới
 * @param {Object} author - Discord user
 */
export async function addWordToGame(channelId, word, author) {
  const game = getCachedGame(channelId);
  if (!game) return;

  // Update cache
  game.currentWord = word;
  game.lastPlayer = {
    userId: author.id,
    username: author.username,
  };
  game.usedWords.push(word);

  // Update hoặc thêm player
  const playerIndex = game.players.findIndex((p) => p.userId === author.id);
  if (playerIndex !== -1) {
    game.players[playerIndex].wordsCount += 1;
  } else {
    game.players.push({
      userId: author.id,
      username: author.username,
      wordsCount: 1,
      searchCount: 0,
    });
  }

  // Save vào DB (async, không chờ)
  const dbUpdate = {
    $set: {
      currentWord: word,
      lastPlayer: game.lastPlayer,
    },
    $push: { usedWords: word },
  };

  // Nếu player mới, thêm vào array; nếu đã có, increment wordsCount
  if (playerIndex === -1) {
    dbUpdate.$push.players = {
      userId: author.id,
      username: author.username,
      wordsCount: 1,
      searchCount: 0,
    };
  } else {
    dbUpdate.$inc = {
      [`players.${playerIndex}.wordsCount`]: 1,
    };
  }

  WordChainGame.updateOne({ channelId, endedAt: null }, dbUpdate).catch((err) =>
    console.error('Lỗi khi save game state:', err)
  );
}

/**
 * Set game state vào cache (khi tạo mới)
 * @param {string} channelId - Channel ID
 * @param {Object} gameState - Game state object
 */
export function setGameCache(channelId, gameState) {
  activeGames.set(channelId, {
    ...gameState,
    _id: gameState._id?.toString(),
  });
}

/**
 * Xóa game khỏi cache
 * @param {string} channelId - Channel ID
 */
export function removeGameCache(channelId) {
  activeGames.delete(channelId);
}

/**
 * Clear tất cả games cache
 */
export function clearGameCache() {
  activeGames.clear();
}

/**
 * Lấy stats
 */
export function getGameCacheStats() {
  return {
    activeGames: activeGames.size,
    channels: Array.from(activeGames.keys()),
  };
}

/**
 * Lock mechanism để serialize message processing cho mỗi channel
 * Tránh race condition khi nhiều messages đến cùng lúc
 * @param {string} channelId - Channel ID
 * @param {Function} fn - Function cần execute
 * @returns {Promise<any>} Kết quả từ function
 */
export async function withProcessingLock(channelId, fn) {
  // Lấy lock hiện tại hoặc tạo mới
  let lock = processingLocks.get(channelId);
  if (!lock) {
    lock = Promise.resolve();
    processingLocks.set(channelId, lock);
  }

  // Tạo promise mới chờ lock hiện tại xong
  const newLock = lock.then(async () => {
    try {
      return await fn();
    } finally {
      // Xóa lock nếu không còn pending operations
      const currentLock = processingLocks.get(channelId);
      if (currentLock === newLock) {
        processingLocks.delete(channelId);
      }
    }
  });

  // Update lock
  processingLocks.set(channelId, newLock);

  return newLock;
}

/**
 * Force reload game từ DB (bỏ qua cache)
 * @param {string} channelId - Channel ID
 * @returns {Promise<Object|null>}
 */
export async function reloadGameFromDb(channelId) {
  // Xóa cache cũ
  activeGames.delete(channelId);

  // Load lại từ DB
  return await loadGameToCache(channelId);
}
