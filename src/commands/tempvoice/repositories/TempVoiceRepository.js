/**
 * TempVoiceRepository - Data Access Layer
 * Handles all database operations for temporary voice channels
 * Singleton pattern for efficiency
 */

import { TempVoice } from '../../../database/models/TempVoice.js';

class TempVoiceRepository {
  /**
   * Find temp voice by channel ID
   * @param {string} channelId - Discord channel ID
   * @returns {Promise<{ success: boolean, data?: Object, error?: string }>}
   */
  async findByChannelId(channelId) {
    try {
      const tempVoice = await TempVoice.findOne({ channelId });

      return {
        success: true,
        data: tempVoice
      };
    } catch (error) {
      console.error('❌ [TempVoiceRepository] Error finding by channel ID:', error);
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
      console.error('❌ [TempVoiceRepository] Error finding by owner:', error);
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
      console.error('❌ [TempVoiceRepository] Error creating temp voice:', error);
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
      // If channelId is null or undefined, use $unset to remove the field entirely
      // This prevents duplicate key errors with sparse unique index
      if (tempVoice.channelId === null || tempVoice.channelId === undefined) {
        // Use findByIdAndUpdate with new: true to return updated document in one query
        const updated = await TempVoice.findByIdAndUpdate(
          tempVoice._id,
          { $unset: { channelId: '' } },
          { new: true } // Return the updated document
        );

        return {
          success: true,
          data: updated
        };
      }

      // Before save, check if channelId was modified to null
      // This handles cases where channelId was set to null after document was loaded
      if (
        tempVoice.isModified &&
        tempVoice.isModified('channelId') &&
        tempVoice.channelId === null
      ) {
        const updated = await TempVoice.findByIdAndUpdate(
          tempVoice._id,
          { $unset: { channelId: '' } },
          { new: true }
        );

        return {
          success: true,
          data: updated
        };
      }

      const saved = await tempVoice.save();

      return {
        success: true,
        data: saved
      };
    } catch (error) {
      // Handle duplicate key error specifically
      if (error.code === 11000 && error.keyPattern?.channelId) {
        // If duplicate key error on channelId, try to unset it
        try {
          const updated = await TempVoice.findByIdAndUpdate(
            tempVoice._id,
            { $unset: { channelId: '' } },
            { new: true }
          );

          return {
            success: true,
            data: updated
          };
        } catch (retryError) {
          console.error(
            '❌ [TempVoiceRepository] Error retrying update after duplicate key:',
            retryError
          );
        }
      }

      console.error('❌ [TempVoiceRepository] Error updating temp voice:', error);
      return {
        success: false,
        error: 'Failed to update temp voice'
      };
    }
  }

  /**
   * Delete temp voice by channel ID
   * @param {string} channelId - Discord channel ID
   * @returns {Promise<{ success: boolean, error?: string }>}
   */
  async deleteByChannelId(channelId) {
    try {
      await TempVoice.deleteOne({ channelId });

      return { success: true };
    } catch (error) {
      console.error('❌ [TempVoiceRepository] Error deleting temp voice:', error);
      return {
        success: false,
        error: 'Failed to delete temp voice'
      };
    }
  }

  /**
   * Delete temp voice by owner ID
   * @param {string} guildId - Guild ID
   * @param {string} ownerId - Owner user ID
   * @returns {Promise<{ success: boolean, error?: string }>}
   */
  async deleteByOwner(guildId, ownerId) {
    try {
      await TempVoice.deleteOne({ guildId, ownerId });

      return { success: true };
    } catch (error) {
      console.error('❌ [TempVoiceRepository] Error deleting temp voice by owner:', error);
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
