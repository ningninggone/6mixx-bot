import { Guild } from '../../../database/models/Guild.js';
import { cacheRepository } from './CacheRepository.js';
import { logger } from '../../../utils/logger.js';

/**
 * GuildRepository - Data access layer for Guild logConfig
 * Singleton pattern
 *
 * Responsibilities:
 * - All database operations for logConfig
 * - CRUD operations
 * - Cache management
 */
class GuildRepository {
  /**
   * Get logConfig for a guild
   * @param {string} guildId - Discord guild ID
   * @returns {Promise<Object|null>}
   */
  async getLogConfig(guildId) {
    try {
      // Check cache first
      const cacheKey = `guild:${guildId}:log`;
      const cached = cacheRepository.get(cacheKey);
      if (cached) return cached;

      // Load from DB
      const guild = await Guild.findOne({ guildId }, 'logConfig').lean();
      const config = guild?.logConfig || null;

      // Cache result
      if (config) {
        cacheRepository.set(cacheKey, config);
      }

      return config;
    } catch (error) {
      logger.error(`[GuildRepository] Error getting logConfig for ${guildId}`, error, {
        module: 'GuildRepository',
        function: 'getLogConfig',
        guildId
      });
      return null;
    }
  }

  /**
   * Setup message log configuration
   * @param {string} guildId - Discord guild ID
   * @param {string} channelId - Log channel ID
   * @param {string[]} sourceChannelIds - Source channel IDs to monitor
   * @returns {Promise<{success: boolean, error?: string}>}
   */
  async setupMessageLog(guildId, channelId, sourceChannelIds = []) {
    try {
      await Guild.findOneAndUpdate(
        { guildId },
        {
          $set: {
            'logConfig.message.channelId': channelId,
            'logConfig.message.sourceChannelIds': sourceChannelIds
          }
        },
        { upsert: true, new: true }
      );

      // Invalidate cache
      this.invalidateCache(guildId);

      return { success: true };
    } catch (error) {
      logger.error('[GuildRepository] Error setting up message log', error, {
        module: 'GuildRepository',
        function: 'setupMessageLog',
        guildId,
        channelId
      });
      return { success: false, error: 'SETUP_FAILED' };
    }
  }

  /**
   * Setup moderation log configuration
   * @param {string} guildId - Discord guild ID
   * @param {string} channelId - Log channel ID
   * @returns {Promise<{success: boolean, error?: string}>}
   */
  async setupModerationLog(guildId, channelId) {
    try {
      await Guild.findOneAndUpdate(
        { guildId },
        {
          $set: {
            'logConfig.moderation.channelId': channelId,
            'logConfig.moderation.sourceChannelIds': []
          }
        },
        { upsert: true, new: true }
      );

      // Invalidate cache
      this.invalidateCache(guildId);

      return { success: true };
    } catch (error) {
      logger.error('[GuildRepository] Error setting up moderation log', error, {
        module: 'GuildRepository',
        function: 'setupModerationLog',
        guildId,
        channelId
      });
      return { success: false, error: 'SETUP_FAILED' };
    }
  }

  /**
   * Get message log channel ID
   * @param {string} guildId - Discord guild ID
   * @returns {Promise<string|null>}
   */
  async getMessageLogChannelId(guildId) {
    try {
      const config = await this.getLogConfig(guildId);
      return config?.message?.channelId || null;
    } catch (error) {
      logger.error('[GuildRepository] Error getting message log channel ID', error, {
        module: 'GuildRepository',
        function: 'getMessageLogChannelId',
        guildId
      });
      return null;
    }
  }

  /**
   * Get message log source channel IDs
   * @param {string} guildId - Discord guild ID
   * @returns {Promise<string[]>}
   */
  async getMessageLogSourceChannelIds(guildId) {
    try {
      const config = await this.getLogConfig(guildId);
      const list = config?.message?.sourceChannelIds || null;
      return Array.isArray(list) ? list.slice() : [];
    } catch (error) {
      logger.error('[GuildRepository] Error getting message log source channels', error, {
        module: 'GuildRepository',
        function: 'getMessageLogSourceChannelIds',
        guildId
      });
      return [];
    }
  }

  /**
   * Get moderation log channel ID
   * @param {string} guildId - Discord guild ID
   * @returns {Promise<string|null>}
   */
  async getModerationLogChannelId(guildId) {
    try {
      const config = await this.getLogConfig(guildId);
      return config?.moderation?.channelId || null;
    } catch (error) {
      logger.error('[GuildRepository] Error getting moderation log channel ID', error, {
        module: 'GuildRepository',
        function: 'getModerationLogChannelId',
        guildId
      });
      return null;
    }
  }

  /**
   * Invalidate cache for guild
   * @param {string} guildId - Discord guild ID
   */
  invalidateCache(guildId) {
    const cacheKey = `guild:${guildId}:log`;
    cacheRepository.delete(cacheKey);
  }
}

export const guildRepository = new GuildRepository();

