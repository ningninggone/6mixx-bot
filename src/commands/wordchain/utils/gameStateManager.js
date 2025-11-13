import { WordChainGame } from '../../../database/models/WordChainGame.js';

/**
 * Game state manager - quản lý state trong memory
 * Giảm DB queries bằng cách cache game state
 */

// In-memory game states
const activeGames = new Map();

// Lock queue để serialize message processing cho mỗi channel (tránh race condition)
const processingLocks = new Map();

// Batch DB writes - Queue để gom nhiều updates lại
const pendingUpdates = new Map();
const BATCH_DELAY = 1000; // 1s delay để batch updates

/**
 * Load game từ DB vào cache
 * @param {string} channelId - Channel ID
 * @returns {Promise<Object|null>}
 */
export async function loadGameToCache(channelId) {
  const game = await WordChainGame.findOne({
    channelId,
    endedAt: null
  }).lean();

  if (game) {
    // Convert _id to string để serialize được
    const gameState = {
      ...game,
      _id: game._id.toString(),
      usedWordsSet: new Set(game.usedWords) // Cache Set cho O(1) lookup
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
    await WordChainGame.updateOne({ channelId, endedAt: null }, { $set: updates });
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

  // Update cache ngay
  game.currentWord = word;
  game.lastPlayer = {
    userId: author.id,
    username: author.username
  };
  game.usedWords.push(word);
  game.usedWordsSet.add(word); // Update cached Set

  // Update hoặc thêm player
  const playerIndex = game.players.findIndex(p => p.userId === author.id);
  if (playerIndex !== -1) {
    game.players[playerIndex].wordsCount += 1;
  } else {
    game.players.push({
      userId: author.id,
      username: author.username,
      wordsCount: 1,
      searchCount: 0
    });
  }

  // Queue DB update (batch sau BATCH_DELAY)
  queueDbUpdate(channelId, {
    word,
    currentWord: word,
    lastPlayer: game.lastPlayer,
    playerIndex,
    newPlayer: playerIndex === -1 ? game.players[game.players.length - 1] : null
  });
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
    usedWordsSet: new Set(gameState.usedWords || []) // Cache Set cho game mới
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
    channels: Array.from(activeGames.keys())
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

/**
 * Queue DB update để batch sau BATCH_DELAY
 * @param {string} channelId - Channel ID
 * @param {Object} update - Update data
 */
function queueDbUpdate(channelId, update) {
  // Lấy queue hiện tại hoặc tạo mới
  let queue = pendingUpdates.get(channelId);

  if (!queue) {
    queue = { updates: [], timeout: null };
    pendingUpdates.set(channelId, queue);
  }

  // Clear timeout cũ (reset timer)
  if (queue.timeout) {
    clearTimeout(queue.timeout);
  }

  // Thêm update vào queue
  queue.updates.push(update);

  // Set timeout mới để flush sau BATCH_DELAY
  queue.timeout = setTimeout(() => flushUpdates(channelId), BATCH_DELAY);
}

/**
 * Flush tất cả pending updates vào DB
 * @param {string} channelId - Channel ID
 */
async function flushUpdates(channelId) {
  const queue = pendingUpdates.get(channelId);
  if (!queue || queue.updates.length === 0) return;

  // Lấy và xóa queue
  const { updates } = queue;
  pendingUpdates.delete(channelId);

  try {
    // Lấy update cuối cùng cho currentWord và lastPlayer
    const lastUpdate = updates[updates.length - 1];

    // Gom tất cả words vào 1 array
    const allWords = updates.map(u => u.word);

    // Chuẩn bị DB update
    const dbUpdate = {
      $set: {
        currentWord: lastUpdate.currentWord,
        lastPlayer: lastUpdate.lastPlayer
      },
      $push: { usedWords: { $each: allWords } }
    };

    // Xử lý player updates
    const playerUpdates = new Map(); // userId -> { index, increment, newPlayer }

    for (const update of updates) {
      if (update.newPlayer) {
        // Player mới - chỉ push player cuối cùng nếu chưa tồn tại
        playerUpdates.set(update.newPlayer.userId, {
          type: 'new',
          player: update.newPlayer
        });
      } else if (update.playerIndex !== -1) {
        // Player cũ - gom tất cả increments
        const existing = playerUpdates.get(update.lastPlayer.userId);
        if (existing && existing.type === 'increment') {
          existing.increment += 1;
        } else {
          playerUpdates.set(update.lastPlayer.userId, {
            type: 'increment',
            index: update.playerIndex,
            increment: 1
          });
        }
      }
    }

    // Apply player updates
    const newPlayers = [];
    const incrementOps = {};

    for (const playerUpdate of playerUpdates.values()) {
      if (playerUpdate.type === 'new') {
        newPlayers.push(playerUpdate.player);
      } else if (playerUpdate.type === 'increment') {
        incrementOps[`players.${playerUpdate.index}.wordsCount`] = playerUpdate.increment;
      }
    }

    // Strategy: Push new players trước, sau đó increment
    // Để tránh index conflict khi có cả new và increment trong cùng batch

    // Query 1: Update words + push new players (nếu có)
    if (newPlayers.length > 0) {
      dbUpdate.$push.players = { $each: newPlayers };
    }
    await WordChainGame.updateOne({ channelId, endedAt: null }, dbUpdate);

    // Query 2: Increment existing players (nếu có) - chạy sau khi push xong
    if (Object.keys(incrementOps).length > 0) {
      await WordChainGame.updateOne(
        { channelId, endedAt: null },
        { $inc: incrementOps }
      );
    }

    const dbWrites = 1 + (Object.keys(incrementOps).length > 0 ? 1 : 0);
    console.log(
      `✅ Batch update: ${updates.length} operations → ${dbWrites} DB write(s) (channel: ${channelId})`
    );
  } catch (err) {
    console.error('❌ Lỗi khi batch update game state:', err);
  }
}

/**
 * Flush tất cả pending updates ngay lập tức (dùng khi shutdown)
 */
export async function flushAllPendingUpdates() {
  const channels = Array.from(pendingUpdates.keys());

  console.log(`🔄 Flushing ${channels.length} pending updates...`);

  await Promise.all(channels.map(channelId => flushUpdates(channelId)));

  console.log('✅ All pending updates flushed');
}
