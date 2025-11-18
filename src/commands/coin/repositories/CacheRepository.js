import { logger } from '../../../utils/logger.js';

/**
 * CacheRepository - In-memory cache management for cooldown
 * Singleton pattern
 */
class CacheRepository {
  #cooldownCache = new Map(); // userId -> { timestamp: number, expiresAt: number }
  #multiplierCache = new Map(); // userId -> { multiplier: number, expiresAt: number }
  #locks = new Map();
  #cacheTTL = 24 * 60 * 60 * 1000; // 24 hours

  /**
   * Get cooldown entry from cache
   * @param {string} userId - User ID
   * @returns {Object|null} Cache entry or null
   */
  getCooldown(userId) {
    const entry = this.#cooldownCache.get(userId);
    if (!entry) return null;

    // Check if expired
    const now = Date.now();
    if (entry.expiresAt < now) {
      this.#cooldownCache.delete(userId);
      return null;
    }

    return entry;
  }

  /**
   * Set cooldown entry in cache
   * @param {string} userId - User ID
   * @param {number} timestamp - Cooldown timestamp
   */
  setCooldown(userId, timestamp) {
    const now = Date.now();
    this.#cooldownCache.set(userId, {
      timestamp,
      expiresAt: now + this.#cacheTTL
    });
  }

  /**
   * Delete cooldown entry
   * @param {string} userId - User ID
   */
  deleteCooldown(userId) {
    this.#cooldownCache.delete(userId);
  }

  /**
   * Get multiplier entry from cache
   * @param {string} userId - User ID
   * @returns {number|null} Multiplier value or null
   */
  getMultiplier(userId) {
    const entry = this.#multiplierCache.get(userId);
    if (!entry) return null;

    // Check if expired
    const now = Date.now();
    if (entry.expiresAt < now) {
      this.#multiplierCache.delete(userId);
      return null;
    }

    return entry.multiplier;
  }

  /**
   * Set multiplier entry in cache
   * @param {string} userId - User ID
   * @param {number} multiplier - Multiplier value
   */
  setMultiplier(userId, multiplier) {
    const now = Date.now();
    this.#multiplierCache.set(userId, {
      multiplier,
      expiresAt: now + this.#cacheTTL
    });
  }

  /**
   * Delete multiplier entry
   * @param {string} userId - User ID
   */
  deleteMultiplier(userId) {
    this.#multiplierCache.delete(userId);
  }

  /**
   * Clear all cooldown cache
   */
  clearAll() {
    this.#cooldownCache.clear();
  }

  /**
   * Get cache statistics
   * @returns {Object} Statistics
   */
  getStats() {
    return {
      cachedCooldowns: this.#cooldownCache.size,
      cachedMultipliers: this.#multiplierCache.size,
      cacheTTL: this.#cacheTTL
    };
  }

  /**
   * Cleanup expired cache entries
   */
  cleanupExpired() {
    const now = Date.now();
    let cleanedCooldowns = 0;
    let cleanedMultipliers = 0;

    // Clean cooldown cache
    for (const [userId, entry] of this.#cooldownCache.entries()) {
      if (entry.expiresAt < now) {
        this.#cooldownCache.delete(userId);
        cleanedCooldowns++;
      }
    }

    // Clean multiplier cache
    for (const [userId, entry] of this.#multiplierCache.entries()) {
      if (entry.expiresAt < now) {
        this.#multiplierCache.delete(userId);
        cleanedMultipliers++;
      }
    }

    if (cleanedCooldowns > 0 || cleanedMultipliers > 0) {
      logger.info(
        `Cleaned ${cleanedCooldowns} cooldown and ${cleanedMultipliers} multiplier cache entries`,
        {
          module: 'CacheRepository',
          function: 'cleanExpiredEntries'
        }
      );
    }
  }

  /**
   * Execute function with lock
   * @param {string} key - Lock key
   * @param {Function} fn - Function to execute
   * @returns {Promise<any>}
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

// Singleton instance
export const cacheRepository = new CacheRepository();

// Cleanup expired entries every hour
setInterval(() => cacheRepository.cleanupExpired(), 60 * 60 * 1000);
