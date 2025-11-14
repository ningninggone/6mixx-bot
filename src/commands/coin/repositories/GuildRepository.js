import { Guild } from '../../../database/models/Guild.js';
import { invalidateGuildCache } from '../../../utils/cacheManager.js';
import { getCachedGuild } from '../../../utils/cacheManager.js';

/**
 * GuildRepository - Data access layer for Guild coinConfig
 * Singleton pattern
 *
 * Responsibilities:
 * - All database operations for coinConfig
 * - Excluded channels/roles management
 * - Special channels management
 */
class GuildRepository {
  /**
   * Get coin config for guild
   * @param {string} guildId - Discord guild ID
   * @returns {Promise<Object>}
   */
  async getCoinConfig(guildId) {
    try {
      const guildData = await getCachedGuild(guildId);
      return guildData?.coinConfig || {
        excludedChannelIds: [],
        excludedRoleIds: [],
        specialChannelIds: [],
        lastAwardAt: null
      };
    } catch (error) {
      console.error(`[GuildRepository] Error getting coinConfig for ${guildId}:`, error);
      return {
        excludedChannelIds: [],
        excludedRoleIds: [],
        specialChannelIds: [],
        lastAwardAt: null
      };
    }
  }

  /**
   * Update excluded channels
   * @param {string} guildId - Discord guild ID
   * @param {string[]} channelIds - Channel IDs
   * @param {string} action - 'add' or 'remove'
   * @returns {Promise<{success: boolean, config?: Object, error?: string}>}
   */
  async updateExcludedChannels(guildId, channelIds, action) {
    try {
      const config = await this.getCoinConfig(guildId);

      if (action === 'add') {
        // Add new IDs (avoid duplicates)
        const newIds = channelIds.filter(id => !config.excludedChannelIds.includes(id));
        config.excludedChannelIds.push(...newIds);
      } else if (action === 'remove') {
        // Remove IDs
        config.excludedChannelIds = config.excludedChannelIds.filter(
          id => !channelIds.includes(id)
        );
      }

      // Update database
      await Guild.findOneAndUpdate(
        { guildId },
        { $set: { coinConfig: config } },
        { upsert: true, new: true }
      );

      // Invalidate cache
      invalidateGuildCache(guildId);

      return { success: true, config };
    } catch (error) {
      console.error('[GuildRepository] Error updating excluded channels:', error);
      return { success: false, error: 'DATABASE_ERROR' };
    }
  }

  /**
   * Update excluded roles
   * @param {string} guildId - Discord guild ID
   * @param {string[]} roleIds - Role IDs
   * @param {string} action - 'add' or 'remove'
   * @returns {Promise<{success: boolean, config?: Object, error?: string}>}
   */
  async updateExcludedRoles(guildId, roleIds, action) {
    try {
      const config = await this.getCoinConfig(guildId);

      if (action === 'add') {
        // Add new IDs (avoid duplicates)
        const newIds = roleIds.filter(id => !config.excludedRoleIds.includes(id));
        config.excludedRoleIds.push(...newIds);
      } else if (action === 'remove') {
        // Remove IDs
        config.excludedRoleIds = config.excludedRoleIds.filter(id => !roleIds.includes(id));
      }

      // Update database
      await Guild.findOneAndUpdate(
        { guildId },
        { $set: { coinConfig: config } },
        { upsert: true, new: true }
      );

      // Invalidate cache
      invalidateGuildCache(guildId);

      return { success: true, config };
    } catch (error) {
      console.error('[GuildRepository] Error updating excluded roles:', error);
      return { success: false, error: 'DATABASE_ERROR' };
    }
  }

  /**
   * Update special channels
   * @param {string} guildId - Discord guild ID
   * @param {string[]} channelIds - Channel IDs
   * @param {string} action - 'add' or 'remove'
   * @returns {Promise<{success: boolean, config?: Object, error?: string}>}
   */
  async updateSpecialChannels(guildId, channelIds, action) {
    try {
      const config = await this.getCoinConfig(guildId);

      if (action === 'add') {
        // Add new IDs (avoid duplicates)
        const newIds = channelIds.filter(id => !config.specialChannelIds.includes(id));
        config.specialChannelIds.push(...newIds);
      } else if (action === 'remove') {
        // Remove IDs
        config.specialChannelIds = config.specialChannelIds.filter(
          id => !channelIds.includes(id)
        );
      }

      // Update database
      await Guild.findOneAndUpdate(
        { guildId },
        { $set: { coinConfig: config } },
        { upsert: true, new: true }
      );

      // Invalidate cache
      invalidateGuildCache(guildId);

      return { success: true, config };
    } catch (error) {
      console.error('[GuildRepository] Error updating special channels:', error);
      return { success: false, error: 'DATABASE_ERROR' };
    }
  }
}

export const guildRepository = new GuildRepository();

