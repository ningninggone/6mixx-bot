/**
 * CacheRepository - Game state management and lock mechanism
 * Singleton pattern
 *
 * Responsibilities:
 * - Store game states in memory
 * - Lock mechanism to prevent concurrent games
 * - Game state CRUD operations
 */
class CacheRepository {
  #games = new Map(); // userId -> gameState
  #locks = new Map(); // userId -> Promise
  #lockTimestamps = new Map(); // userId -> timestamp (for timeout detection)
  #LOCK_TIMEOUT = 5 * 60 * 1000; // 5 minutes

  /**
   * Get game state for user
   * @param {string} userId - User ID
   * @returns {Object|null} Game state or null
   */
  getGame(userId) {
    return this.#games.get(userId) || null;
  }

  /**
   * Set game state for user
   * @param {string} userId - User ID
   * @param {Object} gameState - Game state object
   */
  setGame(userId, gameState) {
    this.#games.set(userId, gameState);
  }

  /**
   * Delete game state for user
   * @param {string} userId - User ID
   */
  deleteGame(userId) {
    this.#games.delete(userId);
  }

  /**
   * Check if user has an active game
   * @param {string} userId - User ID
   * @returns {boolean}
   */
  hasGame(userId) {
    return this.#games.has(userId);
  }

  /**
   * Check if user is locked (has pending operation)
   * @param {string} userId - User ID
   * @returns {boolean}
   */
  isLocked(userId) {
    return this.#locks.has(userId);
  }

  /**
   * Execute function with lock to prevent concurrent operations
   * @param {string} userId - User ID
   * @param {Function} fn - Function to execute within lock
   * @returns {Promise<any>} Result from function
   */
  async withLock(userId, fn) {
    // Check for stale lock and cleanup if needed
    this.#checkAndCleanupStaleLock(userId);

    // Get current lock or create new one
    let lock = this.#locks.get(userId);
    if (!lock) {
      lock = Promise.resolve();
      this.#locks.set(userId, lock);
      this.#lockTimestamps.set(userId, Date.now());
    }

    // Create new promise that waits for current lock
    const newLock = lock.then(async () => {
      try {
        // Update timestamp when operation starts
        this.#lockTimestamps.set(userId, Date.now());
        return await fn();
      } catch (error) {
        // Ensure lock is released even on error
        const currentLock = this.#locks.get(userId);
        if (currentLock === newLock) {
          this.#locks.delete(userId);
          this.#lockTimestamps.delete(userId);
        }
        throw error; // Re-throw to maintain error handling
      } finally {
        // Remove lock if no pending operations
        const currentLock = this.#locks.get(userId);
        if (currentLock === newLock) {
          this.#locks.delete(userId);
          this.#lockTimestamps.delete(userId);
        }
      }
    });

    // Update lock
    this.#locks.set(userId, newLock);
    this.#lockTimestamps.set(userId, Date.now());

    return newLock;
  }

  /**
   * Check and cleanup stale lock (lock older than timeout)
   * @param {string} userId - User ID
   * @private
   */
  #checkAndCleanupStaleLock(userId) {
    const timestamp = this.#lockTimestamps.get(userId);
    if (timestamp) {
      const age = Date.now() - timestamp;
      if (age > this.#LOCK_TIMEOUT) {
        // Lock is stale, remove it
        this.#locks.delete(userId);
        this.#lockTimestamps.delete(userId);
      }
    }
  }

  /**
   * Force unlock user (remove lock)
   * @param {string} userId - User ID
   */
  unlock(userId) {
    this.#locks.delete(userId);
    this.#lockTimestamps.delete(userId);
  }

  /**
   * Clear all games and locks
   */
  clear() {
    this.#games.clear();
    this.#locks.clear();
    this.#lockTimestamps.clear();
  }

  /**
   * Cleanup all stale locks (locks older than timeout)
   * Should be called periodically
   */
  cleanupStaleLocks() {
    const now = Date.now();
    let cleanedCount = 0;

    for (const [userId, timestamp] of this.#lockTimestamps.entries()) {
      const age = now - timestamp;
      if (age > this.#LOCK_TIMEOUT) {
        // Lock is stale, remove it
        this.#locks.delete(userId);
        this.#lockTimestamps.delete(userId);
        cleanedCount++;
      }
    }

    return cleanedCount;
  }

  /**
   * Get number of active games
   * @returns {number}
   */
  getGameCount() {
    return this.#games.size;
  }

  /**
   * Get number of active locks
   * @returns {number}
   */
  getLockCount() {
    return this.#locks.size;
  }
}

export const cacheRepository = new CacheRepository();
