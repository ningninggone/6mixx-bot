/**
 * CacheRepository - In-memory cache management for confession feature
 * Singleton pattern
 */
class CacheRepository {
  #cache = new Map();
  #locks = new Map();

  /**
   * Get value from cache
   * @param {string} key - Cache key
   * @returns {*} Cached value or null
   */
  get(key) {
    return this.#cache.get(key) || null;
  }

  /**
   * Set value in cache
   * @param {string} key - Cache key
   * @param {*} value - Value to cache
   */
  set(key, value) {
    this.#cache.set(key, value);
  }

  /**
   * Delete value from cache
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
  }

  /**
   * Execute function with lock
   * @param {string} key - Lock key
   * @param {Function} fn - Function to execute
   * @returns {Promise<*>} Function result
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

