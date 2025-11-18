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
    // Get current lock or create new one
    let lock = this.#locks.get(userId);
    if (!lock) {
      lock = Promise.resolve();
      this.#locks.set(userId, lock);
    }

    // Create new promise that waits for current lock
    const newLock = lock.then(async () => {
      try {
        return await fn();
      } finally {
        // Remove lock if no pending operations
        const currentLock = this.#locks.get(userId);
        if (currentLock === newLock) {
          this.#locks.delete(userId);
        }
      }
    });

    // Update lock
    this.#locks.set(userId, newLock);

    return newLock;
  }

  /**
   * Force unlock user (remove lock)
   * @param {string} userId - User ID
   */
  unlock(userId) {
    this.#locks.delete(userId);
  }

  /**
   * Clear all games and locks
   */
  clear() {
    this.#games.clear();
    this.#locks.clear();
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

