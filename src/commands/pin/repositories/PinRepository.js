/**
 * PinRepository - Data access layer for pin feature
 * Singleton pattern
 *
 * Responsibilities:
 * - All database operations
 * - CRUD operations for pin configurations
 * - Query optimization
 */

import { Guild } from '../../../database/models/Guild.js';
import { getCachedGuild, invalidateGuildCache } from '../../../utils/cacheManager.js';
import { logger } from '../../../utils/logger.js';

class PinRepository {
  /**
   * Get full pin config for a guild
   * @param {string} guildId - Guild ID
   * @returns {Promise<{channels: Array}>}
   */
  async getPinConfig(guildId) {
    try {
      const guild = await getCachedGuild(guildId);
      return guild?.pinConfig ?? { channels: [] };
    } catch (error) {
      logger.error(`[PinRepository] Error getting pin config for guild ${guildId}`, error, {
        module: 'PinRepository',
        function: 'getPinConfig'
      });
      return { channels: [] };
    }
  }

  /**
   * Get pin entry for specific channel
   * @param {string} guildId - Guild ID
   * @param {string} channelId - Channel ID
   * @returns {Promise<Object|null>}
   */
  async getPinEntry(guildId, channelId) {
    try {
      const config = await this.getPinConfig(guildId);
      return config.channels?.find(c => c.channelId === channelId) || null;
    } catch (error) {
      logger.error(`[PinRepository] Error getting pin entry for channel ${channelId}`, error, {
        module: 'PinRepository',
        function: 'getPinEntry',
        channelId
      });
      return null;
    }
  }

  /**
   * Create or update pin entry for channel
   * @param {string} guildId - Guild ID
   * @param {string} channelId - Channel ID
   * @param {string} content - Pin content
   * @param {Object} fields - Additional fields
   * @returns {Promise<{success: boolean, created?: boolean, error?: string}>}
   */
  async upsertPinEntry(guildId, channelId, content, fields = {}) {
    try {
      const guild = await Guild.findOne({ guildId });
      const now = new Date();

      // Guild doesn't exist - create new
      if (!guild) {
        const doc = new Guild({ guildId, pinConfig: { channels: [] } });
        doc.pinConfig.channels.push({
          channelId,
          content,
          isActive: true,
          lastMessageId: null,
          lastUpdatedAt: now,
          ...fields
        });
        await doc.save();
        invalidateGuildCache(guildId);
        return { success: true, created: true };
      }

      // Initialize pinConfig if not exists
      if (!guild.pinConfig) guild.pinConfig = { channels: [] };
      if (!Array.isArray(guild.pinConfig.channels)) guild.pinConfig.channels = [];

      // Find existing entry
      const idx = guild.pinConfig.channels.findIndex(c => c.channelId === channelId);

      if (idx === -1) {
        // Create new entry
        guild.pinConfig.channels.push({
          channelId,
          content,
          isActive: true,
          lastMessageId: null,
          lastUpdatedAt: now,
          ...fields
        });
      } else {
        // Update existing entry
        const current = guild.pinConfig.channels[idx];
        guild.pinConfig.channels[idx] = {
          ...current,
          content,
          lastUpdatedAt: now,
          ...(fields || {})
        };
      }

      await guild.save();
      invalidateGuildCache(guildId);
      return { success: true, created: idx === -1 };
    } catch (error) {
      logger.error('[PinRepository] Error upserting pin entry', error, {
        module: 'PinRepository',
        function: 'upsertPinEntry',
        channelId
      });
      return { success: false, error: 'SYSTEM_ERROR' };
    }
  }

  /**
   * Remove pin entry for channel
   * @param {string} guildId - Guild ID
   * @param {string} channelId - Channel ID
   * @returns {Promise<{success: boolean, error?: string}>}
   */
  async removePinEntry(guildId, channelId) {
    try {
      // Use findOneAndUpdate to avoid version conflicts
      const result = await Guild.findOneAndUpdate(
        {
          guildId,
          'pinConfig.channels': { $elemMatch: { channelId } }
        },
        {
          $pull: { 'pinConfig.channels': { channelId } }
        },
        { new: true }
      );

      if (!result) {
        return { success: false, error: 'NOT_FOUND' };
      }

      invalidateGuildCache(guildId);
      return { success: true };
    } catch (error) {
      logger.error('[PinRepository] Error removing pin entry', error, {
        module: 'PinRepository',
        function: 'removePinEntry',
        channelId
      });
      return { success: false, error: 'SYSTEM_ERROR' };
    }
  }

  /**
   * Set active status for pin entry
   * @param {string} guildId - Guild ID
   * @param {string} channelId - Channel ID
   * @param {boolean} isActive - Active status
   * @returns {Promise<{success: boolean, error?: string}>}
   */
  async setPinActive(guildId, channelId, isActive) {
    try {
      const guild = await Guild.findOne({ guildId });
      if (!guild) {
        return { success: false, error: 'NOT_FOUND' };
      }

      if (!guild.pinConfig) guild.pinConfig = { channels: [] };

      const idx = guild.pinConfig.channels.findIndex(c => c.channelId === channelId);
      if (idx === -1) {
        return { success: false, error: 'NOT_FOUND' };
      }

      guild.pinConfig.channels[idx].isActive = isActive;
      await guild.save();
      invalidateGuildCache(guildId);
      return { success: true };
    } catch (error) {
      logger.error('[PinRepository] Error setting pin active', error, {
        module: 'PinRepository',
        function: 'setPinActive',
        channelId
      });
      return { success: false, error: 'SYSTEM_ERROR' };
    }
  }

  /**
   * Update last message ID for pin entry
   * @param {string} guildId - Guild ID
   * @param {string} channelId - Channel ID
   * @param {string} messageId - Message ID
   * @returns {Promise<{success: boolean, error?: string}>}
   */
  async setLastMessageId(guildId, channelId, messageId) {
    try {
      const guild = await Guild.findOne({ guildId });
      if (!guild) {
        return { success: false, error: 'NOT_FOUND' };
      }

      const idx = guild.pinConfig?.channels?.findIndex(c => c.channelId === channelId) ?? -1;
      if (idx === -1) {
        return { success: false, error: 'NOT_FOUND' };
      }

      guild.pinConfig.channels[idx].lastMessageId = messageId;
      guild.pinConfig.channels[idx].lastUpdatedAt = new Date();
      await guild.save();
      invalidateGuildCache(guildId);
      return { success: true };
    } catch (error) {
      logger.error('[PinRepository] Error setting last message ID', error, {
        module: 'PinRepository',
        function: 'setLastMessageId',
        channelId
      });
      return { success: false, error: 'SYSTEM_ERROR' };
    }
  }

  /**
   * Clear all pin entries for guild
   * @param {string} guildId - Guild ID
   * @returns {Promise<{success: boolean, count?: number, entries?: Array, error?: string}>}
   */
  async clearAllPinEntries(guildId) {
    try {
      const guild = await Guild.findOne({ guildId });
      if (!guild?.pinConfig?.channels) {
        return { success: false, error: 'NOT_FOUND', count: 0 };
      }

      const entries = [...guild.pinConfig.channels];
      const count = entries.length;

      guild.pinConfig = { channels: [] };
      await guild.save();
      invalidateGuildCache(guildId);

      return { success: true, count, entries };
    } catch (error) {
      logger.error('[PinRepository] Error clearing all pin entries', error, {
        module: 'PinRepository',
        function: 'clearAllPinEntries'
      });
      return { success: false, error: 'SYSTEM_ERROR' };
    }
  }
}

export const pinRepository = new PinRepository();
