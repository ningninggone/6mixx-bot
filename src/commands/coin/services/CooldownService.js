import { userRepository, cacheRepository } from '../repositories/index.js';
import { COIN_CONFIG } from '../utils/config.js';
import { logger } from '../../../utils/logger.js';

/**
 * CooldownService - Cooldown management
 * Singleton pattern
 */
class CooldownService {
  /**
   * Check if can award coin (cooldown expired)
   * @param {string} userId - Discord user ID
   * @returns {Promise<boolean>}
   */
  async canAwardCoin(userId) {
    try {
      // Check cache first
      const cacheEntry = cacheRepository.getCooldown(userId);
      if (cacheEntry) {
        const now = Date.now();
        const cooldownEnd = cacheEntry.timestamp + COIN_CONFIG.COOLDOWN_MS;
        return now >= cooldownEnd;
      }

      // Load from DB if not in cache
      const lastAwardAt = await userRepository.getLastCoinAwardAt(userId);
      if (!lastAwardAt) return true; // No cooldown

      const timestamp = lastAwardAt.getTime();
      cacheRepository.setCooldown(userId, timestamp);

      const now = Date.now();
      const cooldownEnd = timestamp + COIN_CONFIG.COOLDOWN_MS;
      return now >= cooldownEnd;
    } catch (error) {
      logger.error('[CooldownService] Error checking cooldown', error, {
        module: 'CooldownService',
        function: 'canAwardCoin',
        userId
      });
      return true; // Allow on error
    }
  }

  /**
   * Update cooldown after awarding coin
   * @param {string} userId - Discord user ID
   * @returns {Promise<{success: boolean, error?: string}>}
   */
  async updateCooldown(userId) {
    try {
      const now = Date.now();

      // Update cache immediately
      cacheRepository.setCooldown(userId, now);

      // Update DB (async)
      await userRepository.updateCooldown(userId, new Date(now));

      return { success: true };
    } catch (error) {
      logger.error('[CooldownService] Error updating cooldown', error, {
        module: 'CooldownService',
        function: 'updateCooldown',
        userId
      });
      return { success: false, error: 'COOLDOWN_UPDATE_FAILED' };
    }
  }

  /**
   * Get remaining cooldown time
   * @param {string} userId - Discord user ID
   * @returns {Promise<number>} Remaining milliseconds (0 if no cooldown)
   */
  async getRemainingCooldown(userId) {
    try {
      const canAward = await this.canAwardCoin(userId);
      if (canAward) return 0;

      const cacheEntry = cacheRepository.getCooldown(userId);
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
}

export const cooldownService = new CooldownService();

