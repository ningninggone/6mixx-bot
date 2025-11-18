/**
 * Guild Repository for Stat Module
 * Handles database operations for stat config
 */

import { Guild } from '../../../database/models/Guild.js';
import { getCachedGuild, invalidateGuildCache } from '../../../utils/cacheManager.js';
import { logger } from '../../../utils/logger.js';

class GuildRepository {
  /**
   * Get stat config from database (via cache)
   * @param {string} guildId - Discord guild ID
   * @returns {Promise<{ success: boolean, data?: Object, error?: string }>}
   */
  async getStatConfig(guildId) {
    try {
      const guild = await getCachedGuild(guildId);
      return {
        success: true,
        data: guild?.statConfig || null
      };
    } catch (error) {
      logger.error('❌ [GuildRepository] Error getting stat config', error, {
        module: 'GuildRepository',
        function: 'getStatConfig'
      });
      return {
        success: false,
        error: 'Failed to get stat config'
      };
    }
  }

  /**
   * Save or update stat config
   * @param {string} guildId - Discord guild ID
   * @param {Object} updates - Config updates
   * @returns {Promise<{ success: boolean, error?: string }>}
   */
  async saveStatConfig(guildId, updates) {
    try {
      let guildDoc = await Guild.findOne({ guildId });

      if (!guildDoc) {
        guildDoc = new Guild({
          guildId,
          statConfig: updates
        });
      } else {
        if (!guildDoc.statConfig) {
          guildDoc.statConfig = {};
        }
        Object.assign(guildDoc.statConfig, updates);
      }

      await guildDoc.save();
      invalidateGuildCache(guildId);

      return { success: true };
    } catch (error) {
      logger.error('❌ [GuildRepository] Error saving stat config', error, {
        module: 'GuildRepository',
        function: 'saveStatConfig'
      });
      return {
        success: false,
        error: 'Failed to save stat config'
      };
    }
  }

  /**
   * Add role stat to config
   * @param {string} guildId - Discord guild ID
   * @param {string} roleId - Role ID
   * @param {string} channelId - Channel ID
   * @returns {Promise<{ success: boolean, error?: string }>}
   */
  async addRoleStat(guildId, roleId, channelId) {
    try {
      let guildDoc = await Guild.findOne({ guildId });

      if (!guildDoc) {
        guildDoc = new Guild({
          guildId,
          statConfig: {
            roleStats: [{ roleId, channelId }]
          }
        });
        await guildDoc.save();
      } else {
        if (!guildDoc.statConfig) {
          guildDoc.statConfig = {};
        }
        if (!guildDoc.statConfig.roleStats) {
          guildDoc.statConfig.roleStats = [];
        }

        // Check if role already exists
        const existingIndex = guildDoc.statConfig.roleStats.findIndex(rs => rs.roleId === roleId);

        if (existingIndex !== -1) {
          // Update channel ID if role exists
          guildDoc.statConfig.roleStats[existingIndex].channelId = channelId;
        } else {
          // Add new role stat
          guildDoc.statConfig.roleStats.push({ roleId, channelId });
        }

        await guildDoc.save();
      }

      invalidateGuildCache(guildId);
      return { success: true };
    } catch (error) {
      logger.error('❌ [GuildRepository] Error adding role stat', error, {
        module: 'GuildRepository',
        function: 'addRoleStat',
        roleId
      });
      return {
        success: false,
        error: 'Failed to add role stat'
      };
    }
  }

  /**
   * Remove role stat from config
   * @param {string} guildId - Discord guild ID
   * @param {string} roleId - Role ID to remove
   * @returns {Promise<{ success: boolean, error?: string }>}
   */
  async removeRoleStat(guildId, roleId) {
    try {
      await Guild.updateOne(
        { guildId },
        {
          $pull: {
            'statConfig.roleStats': { roleId }
          }
        }
      );

      invalidateGuildCache(guildId);
      return { success: true };
    } catch (error) {
      logger.error('❌ [GuildRepository] Error removing role stat', error, {
        module: 'GuildRepository',
        function: 'removeRoleStat',
        roleId
      });
      return {
        success: false,
        error: 'Failed to remove role stat'
      };
    }
  }

  /**
   * Clear member stat channel ID from config
   * @param {string} guildId - Discord guild ID
   * @returns {Promise<{ success: boolean, error?: string }>}
   */
  async clearMemberStatChannel(guildId) {
    try {
      await Guild.updateOne(
        { guildId },
        {
          $set: {
            'statConfig.memberStatChannelId': null
          }
        }
      );

      invalidateGuildCache(guildId);
      return { success: true };
    } catch (error) {
      logger.error('❌ [GuildRepository] Error clearing member stat', error, {
        module: 'GuildRepository',
        function: 'clearMemberStatChannel'
      });
      return {
        success: false,
        error: 'Failed to clear member stat'
      };
    }
  }
}

// Singleton instance
const guildRepository = new GuildRepository();
export default guildRepository;
