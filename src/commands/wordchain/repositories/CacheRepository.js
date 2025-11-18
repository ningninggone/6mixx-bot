import { BATCH_DELAY } from '../utils/constants.js';
import { logger } from '../../../utils/logger.js';

/**
 * CacheRepository - Quản lý cache và processing locks
 * Singleton pattern để đảm bảo chỉ có 1 instance
 *
 * Responsibilities:
 * - Cache game states trong memory
 * - Processing locks để tránh race conditions
 * - Batch update queue management
 */
class CacheRepository {
  #cache = new Map();
  #processingLocks = new Map();
  #pendingUpdates = new Map();
  #batchDelay = BATCH_DELAY;

  /**
   * Lấy game từ cache
   * @param {string} channelId - Channel ID
   * @returns {Object|null} Game object hoặc null
   */
  get(channelId) {
    return this.#cache.get(channelId) || null;
  }

  /**
   * Lưu game vào cache
   * @param {string} channelId - Channel ID
   * @param {Object} game - Game object
   */
  set(channelId, game) {
    // Ensure usedWordsSet exists for performance
    if (game && !game.usedWordsSet) {
      game.usedWordsSet = new Set(game.usedWords || []);
    }
    this.#cache.set(channelId, game);
  }

  /**
   * Xóa game khỏi cache
   * @param {string} channelId - Channel ID
   */
  delete(channelId) {
    this.#cache.delete(channelId);
    // Also clear any pending updates for this channel
    this.#pendingUpdates.delete(channelId);
  }

  /**
   * Xóa tất cả games khỏi cache
   */
  clear() {
    this.#cache.clear();
    this.#processingLocks.clear();
    this.#pendingUpdates.clear();
  }

  /**
   * Lấy cache statistics
   * @returns {Object} Stats object
   */
  getStats() {
    return {
      activeGames: this.#cache.size,
      channels: Array.from(this.#cache.keys()),
      pendingUpdates: this.#pendingUpdates.size
    };
  }

  /**
   * Processing lock để serialize message processing
   * Tránh race condition khi nhiều messages đến cùng lúc
   *
   * @param {string} channelId - Channel ID
   * @param {Function} fn - Function cần execute trong lock
   * @returns {Promise<any>} Result từ function
   */
  async withLock(channelId, fn) {
    // Lấy lock hiện tại hoặc tạo mới
    let lock = this.#processingLocks.get(channelId);
    if (!lock) {
      lock = Promise.resolve();
      this.#processingLocks.set(channelId, lock);
    }

    // Tạo promise mới chờ lock hiện tại xong
    const newLock = lock.then(async () => {
      try {
        return await fn();
      } finally {
        // Xóa lock nếu không còn pending operations
        const currentLock = this.#processingLocks.get(channelId);
        if (currentLock === newLock) {
          this.#processingLocks.delete(channelId);
        }
      }
    });

    // Update lock
    this.#processingLocks.set(channelId, newLock);

    return newLock;
  }

  /**
   * Queue DB update để batch sau BATCH_DELAY
   * @param {string} channelId - Channel ID
   * @param {Object} update - Update data
   * @param {Function} flushCallback - Callback để flush updates
   */
  queueUpdate(channelId, update, flushCallback) {
    // Lấy queue hiện tại hoặc tạo mới
    let queue = this.#pendingUpdates.get(channelId);

    if (!queue) {
      queue = { updates: [], timeout: null };
      this.#pendingUpdates.set(channelId, queue);
    }

    // Clear timeout cũ (reset timer)
    if (queue.timeout) {
      clearTimeout(queue.timeout);
    }

    // Thêm update vào queue
    queue.updates.push(update);

    // Set timeout mới để flush sau BATCH_DELAY
    queue.timeout = setTimeout(() => {
      const queueData = this.#pendingUpdates.get(channelId);
      if (queueData) {
        this.#pendingUpdates.delete(channelId);
        flushCallback(channelId, queueData.updates);
      }
    }, this.#batchDelay);
  }

  /**
   * Lấy pending updates cho channel
   * @param {string} channelId - Channel ID
   * @returns {Array|null} Updates array hoặc null
   */
  getPendingUpdates(channelId) {
    const queue = this.#pendingUpdates.get(channelId);
    return queue ? queue.updates : null;
  }

  /**
   * Flush tất cả pending updates ngay lập tức
   * Dùng khi shutdown gracefully
   *
   * @param {Function} flushCallback - Callback để flush từng channel
   * @returns {Promise<void>}
   */
  async flushAllPendingUpdates(flushCallback) {
    const channels = Array.from(this.#pendingUpdates.keys());

    logger.info(`🔄 Flushing ${channels.length} pending updates...`, {
      module: 'CacheRepository',
      function: 'flushAllPendingUpdates',
      channelsCount: channels.length
    });

    await Promise.all(
      channels.map(async channelId => {
        const queue = this.#pendingUpdates.get(channelId);
        if (queue) {
          // Clear timeout
          if (queue.timeout) {
            clearTimeout(queue.timeout);
          }
          // Flush
          this.#pendingUpdates.delete(channelId);
          await flushCallback(channelId, queue.updates);
        }
      })
    );

    logger.info('✅ All pending updates flushed', {
      module: 'CacheRepository',
      function: 'flushAllPendingUpdates'
    });
  }
}

// Export singleton instance
export const cacheRepository = new CacheRepository();
