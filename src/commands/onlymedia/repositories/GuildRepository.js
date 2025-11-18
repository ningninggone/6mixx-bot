import { Guild } from '../../../database/models/Guild.js';
import { cacheRepository } from './CacheRepository.js';
import { logger } from '../../../utils/logger.js';

/**
 * GuildRepository - Data access layer for Guild onlyMediaConfig
 * Singleton pattern
 *
 * Responsibilities:
 * - All database operations for onlyMediaConfig
 * - CRUD operations
 * - Cache management
 */
class GuildRepository {
  /**
   * Get onlyMediaConfig for a guild
   * @param {string} guildId - Discord guild ID
   * @returns {Promise<{channelIds: string[]}|null>}
   */
  async getOnlyMediaConfig(guildId) {
    try {
      // Check cache first
      const cacheKey = `guild:${guildId}:onlymedia`;
      const cached = cacheRepository.get(cacheKey);
      if (cached) return cached;

      // Load from DB
      const guild = await Guild.findOne({ guildId }, 'onlyMediaConfig').lean();
      const config = guild?.onlyMediaConfig || null;

      // Cache result
      if (config) {
        cacheRepository.set(cacheKey, config);
      }

      return config;
    } catch (error) {
      logger.error(`[GuildRepository] Error getting onlyMediaConfig for ${guildId}`, error, {
        module: 'GuildRepository',
        function: 'getOnlyMediaConfig'
      });
      return null;
    }
  }

  /**
   * Add channels to onlyMediaConfig
   * @param {string} guildId - Discord guild ID
   * @param {string[]} channelIds - Channel IDs to add
   * @returns {Promise<{success: boolean, data?: Object, error?: string}>}
   */
  async addChannels(guildId, channelIds) {
    try {
      let guild = await Guild.findOne({ guildId });

      if (!guild) {
        guild = new Guild({ guildId });
      }

      // Initialize onlyMediaConfig if needed
      if (!guild.onlyMediaConfig) {
        guild.onlyMediaConfig = { channelIds: [] };
      }

      if (!guild.onlyMediaConfig.channelIds) {
        guild.onlyMediaConfig.channelIds = [];
      }

      // Add channels, filter out duplicates
      const existingIds = guild.onlyMediaConfig.channelIds || [];
      const newIds = channelIds.filter(id => !existingIds.includes(id));
      guild.onlyMediaConfig.channelIds = [...existingIds, ...newIds];

      await guild.save();

      // Invalidate cache
      this.invalidateCache(guildId);

      return {
        success: true,
        data: {
          addedChannels: newIds,
          allChannels: guild.onlyMediaConfig.channelIds
        }
      };
    } catch (error) {
      logger.error('[GuildRepository] Error adding channels', error, {
        module: 'GuildRepository',
        function: 'addChannels'
      });
      return { success: false, error: 'ADD_FAILED' };
    }
  }

  /**
   * Remove channels from onlyMediaConfig
   * @param {string} guildId - Discord guild ID
   * @param {string[]} channelIds - Channel IDs to remove
   * @returns {Promise<{success: boolean, data?: Object, error?: string}>}
   */
  async removeChannels(guildId, channelIds) {
    try {
      const guild = await Guild.findOne({ guildId });

      if (!guild || !guild.onlyMediaConfig) {
        return { success: false, error: 'NOT_FOUND' };
      }

      // Remove channels
      const existingIds = guild.onlyMediaConfig.channelIds || [];
      guild.onlyMediaConfig.channelIds = existingIds.filter(id => !channelIds.includes(id));

      await guild.save();

      // Invalidate cache
      this.invalidateCache(guildId);

      return {
        success: true,
        data: {
          removedChannels: channelIds,
          remainingChannels: guild.onlyMediaConfig.channelIds
        }
      };
    } catch (error) {
      logger.error('[GuildRepository] Error removing channels', error, {
        module: 'GuildRepository',
        function: 'removeChannels'
      });
      return { success: false, error: 'REMOVE_FAILED' };
    }
  }

  /**
   * Get list of onlyMedia channel IDs
   * @param {string} guildId - Discord guild ID
   * @returns {Promise<string[]>}
   */
  async getChannelIds(guildId) {
    try {
      const config = await this.getOnlyMediaConfig(guildId);
      return config?.channelIds || [];
    } catch (error) {
      logger.error('[GuildRepository] Error getting channel IDs', error, {
        module: 'GuildRepository',
        function: 'getChannelIds'
      });
      return [];
    }
  }

  /**
   * Invalidate cache for guild
   * @param {string} guildId - Discord guild ID
   */
  invalidateCache(guildId) {
    const cacheKey = `guild:${guildId}:onlymedia`;
    cacheRepository.delete(cacheKey);
  }
}

export const guildRepository = new GuildRepository();

