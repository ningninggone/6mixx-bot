/**
 * CacheRepository - In-memory cache management for tickets
 * Singleton pattern
 *
 * Responsibilities:
 * - Manage ticket cache
 * - Handle cache locks for concurrent operations
 * - Provide cache invalidation methods
 */

class CacheRepository {
  #cache = new Map();
  #locks = new Map();

  /**
   * Get cached value
   * @param {string} key - Cache key
   * @returns {*} Cached value or null
   */
  get(key) {
    return this.#cache.get(key) || null;
  }

  /**
   * Set cache value
   * @param {string} key - Cache key
   * @param {*} value - Value to cache
   */
  set(key, value) {
    this.#cache.set(key, value);
  }

  /**
   * Delete cached value
   * @param {string} key - Cache key
   */
  delete(key) {
    this.#cache.delete(key);
  }

  /**
   * Clear all cache
   */
  clear() {
    this.#cache.clear();
    this.#locks.clear();
  }

  /**
   * Execute function with lock to prevent concurrent modifications
   * @param {string} key - Lock key
   * @param {Function} fn - Async function to execute
   * @returns {Promise<*>} Result from fn
   */
  async withLock(key, fn) {
    let lock = this.#locks.get(key);
    if (!lock) {
      lock = Promise.resolve();
      this.#locks.set(key, lock);
    }

    const newLock = lock.then(async () => {
      try {
        return await fn();
      } finally {
        const currentLock = this.#locks.get(key);
        if (currentLock === newLock) {
          this.#locks.delete(key);
        }
      }
    });

    this.#locks.set(key, newLock);
    return newLock;
  }
}

export const cacheRepository = new CacheRepository();

