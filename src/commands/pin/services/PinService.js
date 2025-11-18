/**
 * PinService - Core business logic
 * Singleton pattern
 *
 * Responsibilities:
 * - Business logic orchestration
 * - Coordinate between repositories
 * - Return Result objects
 */

import { pinRepository } from '../repositories/index.js';
import { validationService } from './ValidationService.js';
import { logger } from '../../../utils/logger.js';

class PinService {
  /**
   * Create or update pin for channel
   * @param {string} guildId - Guild ID
   * @param {string} channelId - Channel ID
   * @param {string} content - Pin content
   * @param {Object} channel - Discord channel
   * @param {Object} botUser - Bot user
   * @returns {Promise<{success: boolean, created?: boolean, data?: Object, error?: string}>}
   */
  async createOrUpdatePin(guildId, channelId, content, channel, botUser) {
    try {
      // 1. Validate content
      const contentValidation = validationService.validateContent(content);
      if (!contentValidation.success) {
        return contentValidation;
      }

      // 2. Validate bot permissions
      const permValidation = validationService.validateBotPermissions(channel, botUser);
      if (!permValidation.success) {
        return permValidation;
      }

      // 3. Create or update entry
      const result = await pinRepository.upsertPinEntry(guildId, channelId, content, {
        isActive: true
      });

      if (!result.success) {
        return result;
      }

      return {
        success: true,
        created: result.created
      };
    } catch (error) {
      logger.error('[PinService] Error creating/updating pin', error, {
        module: 'PinService',
        function: 'createOrUpdatePin',
        channelId
      });
      return { success: false, error: 'SYSTEM_ERROR' };
    }
  }

  /**
   * Remove pin from channel
   * @param {string} guildId - Guild ID
   * @param {string} channelId - Channel ID
   * @param {Object} channel - Discord channel
   * @param {Object} botUser - Bot user
   * @returns {Promise<{success: boolean, entry?: Object, error?: string}>}
   */
  async removePin(guildId, channelId, channel, botUser) {
    try {
      // 1. Validate bot permissions
      const permValidation = validationService.validateBotPermissions(channel, botUser);
      if (!permValidation.success) {
        return permValidation;
      }

      // 2. Get entry (for lastMessageId)
      const entry = await pinRepository.getPinEntry(guildId, channelId);

      // 3. Validate entry exists
      const entryValidation = validationService.validatePinExists(entry);
      if (!entryValidation.success) {
        return entryValidation;
      }

      // 4. Remove entry
      const result = await pinRepository.removePinEntry(guildId, channelId);

      if (!result.success) {
        return result;
      }

      return {
        success: true,
        entry
      };
    } catch (error) {
      logger.error('[PinService] Error removing pin', error, {
        module: 'PinService',
        function: 'removePin',
        channelId
      });
      return { success: false, error: 'SYSTEM_ERROR' };
    }
  }

  /**
   * Start pin auto-refresh for channel
   * @param {string} guildId - Guild ID
   * @param {string} channelId - Channel ID
   * @param {Object} channel - Discord channel
   * @param {Object} botUser - Bot user
   * @returns {Promise<{success: boolean, error?: string}>}
   */
  async startPin(guildId, channelId, channel, botUser) {
    try {
      // 1. Validate bot permissions
      const permValidation = validationService.validateBotPermissions(channel, botUser);
      if (!permValidation.success) {
        return permValidation;
      }

      // 2. Get entry
      const entry = await pinRepository.getPinEntry(guildId, channelId);

      // 3. Validate entry exists
      const entryValidation = validationService.validatePinExists(entry);
      if (!entryValidation.success) {
        return entryValidation;
      }

      // 4. Set active to true
      const result = await pinRepository.setPinActive(guildId, channelId, true);

      return result;
    } catch (error) {
      logger.error('[PinService] Error starting pin', error, {
        module: 'PinService',
        function: 'startPin',
        channelId
      });
      return { success: false, error: 'SYSTEM_ERROR' };
    }
  }

  /**
   * Stop pin auto-refresh for channel
   * @param {string} guildId - Guild ID
   * @param {string} channelId - Channel ID
   * @returns {Promise<{success: boolean, error?: string}>}
   */
  async stopPin(guildId, channelId) {
    try {
      // 1. Get entry
      const entry = await pinRepository.getPinEntry(guildId, channelId);

      // 2. Validate entry exists
      const entryValidation = validationService.validatePinExists(entry);
      if (!entryValidation.success) {
        return entryValidation;
      }

      // 3. Set active to false
      const result = await pinRepository.setPinActive(guildId, channelId, false);

      return result;
    } catch (error) {
      logger.error('[PinService] Error stopping pin', error, {
        module: 'PinService',
        function: 'stopPin',
        channelId
      });
      return { success: false, error: 'SYSTEM_ERROR' };
    }
  }

  /**
   * Get pin list for guild
   * @param {string} guildId - Guild ID
   * @returns {Promise<{success: boolean, channels?: Array, error?: string}>}
   */
  async getPinList(guildId) {
    try {
      const config = await pinRepository.getPinConfig(guildId);
      return {
        success: true,
        channels: config.channels || []
      };
    } catch (error) {
      logger.error('[PinService] Error getting pin list', error, {
        module: 'PinService',
        function: 'getPinList'
      });
      return { success: false, error: 'SYSTEM_ERROR' };
    }
  }

  /**
   * Clear all pins for guild
   * @param {string} guildId - Guild ID
   * @returns {Promise<{success: boolean, count?: number, entries?: Array, error?: string}>}
   */
  async clearAllPins(guildId) {
    try {
      const result = await pinRepository.clearAllPinEntries(guildId);
      return result;
    } catch (error) {
      logger.error('[PinService] Error clearing all pins', error, {
        module: 'PinService',
        function: 'clearAllPins'
      });
      return { success: false, error: 'SYSTEM_ERROR' };
    }
  }

  /**
   * Update last message ID after sending pin message
   * @param {string} guildId - Guild ID
   * @param {string} channelId - Channel ID
   * @param {string} messageId - Message ID
   * @returns {Promise<{success: boolean, error?: string}>}
   */
  async updateLastMessageId(guildId, channelId, messageId) {
    try {
      const result = await pinRepository.setLastMessageId(guildId, channelId, messageId);
      return result;
    } catch (error) {
      logger.error('[PinService] Error updating last message ID', error, {
        module: 'PinService',
        function: 'updateLastMessageId',
        channelId
      });
      return { success: false, error: 'SYSTEM_ERROR' };
    }
  }

  /**
   * Get pin entry for channel
   * @param {string} guildId - Guild ID
   * @param {string} channelId - Channel ID
   * @returns {Promise<{success: boolean, entry?: Object, error?: string}>}
   */
  async getPinEntry(guildId, channelId) {
    try {
      const entry = await pinRepository.getPinEntry(guildId, channelId);
      return {
        success: true,
        entry
      };
    } catch (error) {
      logger.error('[PinService] Error getting pin entry', error, {
        module: 'PinService',
        function: 'getPinEntry',
        channelId
      });
      return { success: false, error: 'SYSTEM_ERROR' };
    }
  }
}

export const pinService = new PinService();

