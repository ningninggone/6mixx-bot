import { User } from '../../../database/models/User.js';
import { COIN_CONFIG } from './config.js';
import { logger } from '../../../shared/utils/logger.js';

/**
 * CooldownService - Manages user cooldowns for coin rewards
 * Singleton pattern
 */
class CooldownService {
  #cooldownCache = new Map(); // userId -> { timestamp: number, expiresAt: number }
  #cacheTTL = 24 * 60 * 60 * 1000; // 24 hours

  /**
   * Check if user can receive coin reward (not in cooldown)
   * @param {string} userId - Discord user ID
   * @returns {Promise<boolean>}
   */
  async canAwardCoin(userId) {
    try {
      // Check cache first
      const cacheEntry = this.#cooldownCache.get(userId);
      if (cacheEntry) {
        const now = Date.now();
        const cooldownEnd = cacheEntry.timestamp + COIN_CONFIG.COOLDOWN_MS;
        return now >= cooldownEnd;
      }

      // Load from DB if not in cache
      const userDoc = await User.findOne({ userId }, 'lastCoinAwardAt').lean();
      if (!userDoc || !userDoc.lastCoinAwardAt) {
        return true; // No cooldown record, can award
      }

      const timestamp = userDoc.lastCoinAwardAt.getTime();
      this.#setCooldownCache(userId, timestamp);

      const now = Date.now();
      const cooldownEnd = timestamp + COIN_CONFIG.COOLDOWN_MS;
      return now >= cooldownEnd;
    } catch (error) {
      logger.error('[CooldownService] Error checking cooldown', error, {
        module: 'CooldownService',
        function: 'canAwardCoin',
        userId
      });
      return false; // Default to false on error
    }
  }

  /**
   * Update user's last coin award timestamp
   * @param {string} userId - Discord user ID
   * @returns {Promise<boolean>}
   */
  async updateCooldown(userId) {
    try {
      const now = Date.now();

      // Update cache immediately
      this.#setCooldownCache(userId, now);

      // Update DB (async)
      await User.findOneAndUpdate(
        { userId },
        { $set: { lastCoinAwardAt: new Date(now) } },
        { upsert: true, new: true }
      );
      return true;
    } catch (error) {
      logger.error('[CooldownService] Error updating cooldown', error, {
        module: 'CooldownService',
        function: 'updateCooldown',
        userId
      });
      return false;
    }
  }

  /**
   * Set cooldown entry in cache
   * @param {string} userId - User ID
   * @param {number} timestamp - Cooldown timestamp
   * @private
   */
  #setCooldownCache(userId, timestamp) {
    const now = Date.now();
    this.#cooldownCache.set(userId, {
      timestamp,
      expiresAt: now + this.#cacheTTL
    });
  }

  /**
   * Get remaining cooldown time for user
   * @param {string} userId - Discord user ID
   * @returns {Promise<number>} Remaining milliseconds (0 if can award)
   */
  async getRemainingCooldown(userId) {
    try {
      const canAward = await this.canAwardCoin(userId);
      if (canAward) return 0;

      const cacheEntry = this.#cooldownCache.get(userId);
      if (!cacheEntry) return 0;

      const now = Date.now();
      const cooldownEnd = cacheEntry.timestamp + COIN_CONFIG.COOLDOWN_MS;
      const remaining = cooldownEnd - now;

      return Math.max(0, remaining);
    } catch (error) {
      logger.error('[CooldownService] Error getting remaining cooldown', error, {
        module: 'CooldownService',
        function: 'getRemainingCooldown',
        userId
      });
      return 0;
    }
  }

  /**
   * Cleanup expired cache entries
   */
  cleanupExpired() {
    const now = Date.now();
    let cleanedCooldowns = 0;

    // Clean cooldown cache
    for (const [userId, entry] of this.#cooldownCache.entries()) {
      if (entry.expiresAt < now) {
        this.#cooldownCache.delete(userId);
        cleanedCooldowns++;
      }
    }

    if (cleanedCooldowns > 0) {
      logger.info(`Cleaned ${cleanedCooldowns} cooldown cache entries`, {
        module: 'CooldownService',
        function: 'cleanupExpired'
      });
    }
  }
}

const cooldownService = new CooldownService();

// Cleanup expired entries every hour
setInterval(() => cooldownService.cleanupExpired(), 60 * 60 * 1000);

export { cooldownService };
