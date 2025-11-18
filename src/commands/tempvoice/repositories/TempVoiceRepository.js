/**
 * TempVoiceRepository - Data Access Layer
 * Handles all database operations for temporary voice channels
 * Singleton pattern for efficiency
 */

import { TempVoice } from '../../../database/models/TempVoice.js';
import { logger } from '../../../utils/logger.js';

class TempVoiceRepository {
  /**
   * Find temp voice by channel ID (only active channels)
   * @param {string} channelId - Discord channel ID
   * @returns {Promise<{ success: boolean, data?: Object, error?: string }>}
   */
  async findByChannelId(channelId) {
    try {
      // Only find active (non-deleted) channels
      const tempVoice = await TempVoice.findOne({
        channelId,
        isDeleted: false
      });

      return {
        success: true,
        data: tempVoice
      };
    } catch (error) {
      logger.error('[TempVoiceRepository] Error finding by channel ID', error, {
        module: 'TempVoiceRepository',
        function: 'findByChannelId',
        channelId
      });
      return {
        success: false,
        error: 'Database query failed'
      };
    }
  }

  /**
   * Find temp voice by owner ID
   * @param {string} guildId - Guild ID
   * @param {string} ownerId - Owner user ID
   * @returns {Promise<{ success: boolean, data?: Object, error?: string }>}
   */
  async findByOwner(guildId, ownerId) {
    try {
      const tempVoice = await TempVoice.findOne({ guildId, ownerId });

      return {
        success: true,
        data: tempVoice
      };
    } catch (error) {
      logger.error('[TempVoiceRepository] Error finding by owner', error, {
        module: 'TempVoiceRepository',
        function: 'findByOwner',
        guildId,
        ownerId
      });
      return {
        success: false,
        error: 'Database query failed'
      };
    }
  }

  /**
   * Create new temp voice record
   * @param {Object} data - Temp voice data
   * @returns {Promise<{ success: boolean, data?: Object, error?: string }>}
   */
  async create(data) {
    try {
      const tempVoice = new TempVoice(data);
      const saved = await tempVoice.save();

      return {
        success: true,
        data: saved
      };
    } catch (error) {
      logger.error('[TempVoiceRepository] Error creating temp voice', error, {
        module: 'TempVoiceRepository',
        function: 'create',
        guildId: data.guildId,
        channelId: data.channelId
      });
      return {
        success: false,
        error: 'Failed to create temp voice'
      };
    }
  }

  /**
   * Update temp voice record
   * @param {Object} tempVoice - Temp voice document
   * @returns {Promise<{ success: boolean, data?: Object, error?: string }>}
   */
  async update(tempVoice) {
    try {
      const saved = await tempVoice.save();

      return {
        success: true,
        data: saved
      };
    } catch (error) {
      logger.error('[TempVoiceRepository] Error updating temp voice', error, {
        module: 'TempVoiceRepository',
        function: 'update',
        tempVoiceId: tempVoice._id
      });
      return {
        success: false,
        error: 'Failed to update temp voice'
      };
    }
  }

  /**
   * Delete temp voice by channel ID
   * @deprecated Not used - channels are marked as deleted (isDeleted = true) instead of being removed
   * @param {string} channelId - Discord channel ID
   * @returns {Promise<{ success: boolean, error?: string }>}
   */
  async deleteByChannelId(channelId) {
    try {
      await TempVoice.deleteOne({ channelId });

      return { success: true };
    } catch (error) {
      logger.error('[TempVoiceRepository] Error deleting temp voice', error, {
        module: 'TempVoiceRepository',
        function: 'delete',
        channelId
      });
      return {
        success: false,
        error: 'Failed to delete temp voice'
      };
    }
  }

  /**
   * Delete temp voice by owner ID
   * @deprecated Not used - channels are marked as deleted (isDeleted = true) instead of being removed
   * @param {string} guildId - Guild ID
   * @param {string} ownerId - Owner user ID
   * @returns {Promise<{ success: boolean, error?: string }>}
   */
  async deleteByOwner(guildId, ownerId) {
    try {
      await TempVoice.deleteOne({ guildId, ownerId });

      return { success: true };
    } catch (error) {
      logger.error('[TempVoiceRepository] Error deleting temp voice by owner', error, {
        module: 'TempVoiceRepository',
        function: 'deleteByOwner',
        guildId,
        ownerId
      });
      return {
        success: false,
        error: 'Failed to delete temp voice'
      };
    }
  }
}

// Singleton instance
const tempVoiceRepository = new TempVoiceRepository();
export default tempVoiceRepository;
