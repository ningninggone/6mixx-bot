/**
 * GuildRepository - Data access layer for guild confession config
 * Singleton pattern
 *
 * Responsibilities:
 * - Guild confession config operations
 * - Cache integration
 */

import { Guild } from '../../../database/models/Guild.js';
import { getCachedGuild, invalidateGuildCache } from '../../../utils/cacheManager.js';
import { ERROR_CODES } from '../utils/config.js';
import { logger } from '../../../utils/logger.js';

class GuildRepository {
  /**
   * Get confession config from guild (with cache)
   * @param {string} guildId - Discord guild ID
   * @returns {Promise<Object|null>} Confession config or null
   */
  async getConfessionConfig(guildId) {
    try {
      const guild = await getCachedGuild(guildId);
      return guild?.confessionConfig || null;
    } catch (error) {
      logger.error(`[GuildRepository] Error getting confession config for ${guildId}`, error, {
        module: 'GuildRepository',
        function: 'getConfessionConfig',
        guildId
      });
      return null;
    }
  }

  /**
   * Save or update confession config
   * @param {string} guildId - Discord guild ID
   * @param {Object} config - Confession config
   * @returns {Promise<{success: boolean, data?: Object, error?: string}>}
   */
  async saveConfessionConfig(guildId, config) {
    try {
      let guild = await Guild.findOne({ guildId });

      if (!guild) {
        guild = new Guild({
          guildId,
          confessionConfig: config
        });
      } else {
        guild.confessionConfig = config;
      }

      await guild.save();

      // Invalidate cache
      invalidateGuildCache(guildId);

      return { success: true, data: guild.toObject() };
    } catch (error) {
      logger.error('[GuildRepository] Error saving confession config', error, {
        module: 'GuildRepository',
        function: 'saveConfessionConfig',
        guildId
      });
      return { success: false, error: ERROR_CODES.OPERATION_FAILED };
    }
  }

  /**
   * Invalidate guild cache
   * @param {string} guildId - Discord guild ID
   */
  invalidateCache(guildId) {
    invalidateGuildCache(guildId);
  }
}

export const guildRepository = new GuildRepository();

