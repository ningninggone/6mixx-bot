import { guildRepository } from '../repositories/index.js';
import { validationService } from './ValidationService.js';
import { logger } from '../../../utils/logger.js';

/**
 * OnlyMediaService - Core business logic for OnlyMedia feature
 * Singleton pattern
 *
 * Responsibilities:
 * - Business logic orchestration
 * - Coordinate between repositories
 * - Return Result objects
 */
class OnlyMediaService {
  /**
   * Add channels to onlyMedia list
   * @param {Object} client - Discord client
   * @param {string} guildId - Guild ID
   * @param {string[]} channelIds - Channel IDs to add
   * @returns {Promise<{success: boolean, data?: Object, error?: string, details?: Object}>}
   */
  async addChannels(client, guildId, channelIds) {
    try {
      // 1. Validate channel IDs
      const idsValidation = validationService.validateChannelIds(channelIds);
      if (!idsValidation.success) {
        return idsValidation;
      }

      // 2. Validate channels exist and are correct type
      const channelsValidation = await validationService.validateChannels(
        client,
        channelIds,
        guildId
      );
      if (!channelsValidation.success) {
        return {
          success: false,
          error: channelsValidation.error,
          details: { invalidIds: channelsValidation.invalidIds }
        };
      }

      // 3. Validate bot permissions
      const permsValidation = validationService.validateBotPermissions(
        client,
        channelsValidation.channels
      );
      if (!permsValidation.success) {
        return {
          success: false,
          error: permsValidation.error,
          details: { missingPerms: permsValidation.missingPerms }
        };
      }

      // 4. Add to repository
      const result = await guildRepository.addChannels(guildId, channelIds);

      if (!result.success) {
        return result;
      }

      return {
        success: true,
        data: {
          addedChannels: result.data.addedChannels,
          allChannels: result.data.allChannels
        }
      };
    } catch (error) {
      logger.error('[OnlyMediaService] Error adding channels', error, {
        module: 'OnlyMediaService',
        function: 'addChannels'
      });
      return { success: false, error: 'SYSTEM_ERROR' };
    }
  }

  /**
   * Remove channels from onlyMedia list
   * @param {string} guildId - Guild ID
   * @param {string[]} channelIds - Channel IDs to remove
   * @returns {Promise<{success: boolean, data?: Object, error?: string}>}
   */
  async removeChannels(guildId, channelIds) {
    try {
      // Validate channel IDs
      const idsValidation = validationService.validateChannelIds(channelIds);
      if (!idsValidation.success) {
        return idsValidation;
      }

      // Remove from repository
      const result = await guildRepository.removeChannels(guildId, channelIds);

      if (!result.success) {
        return result;
      }

      return {
        success: true,
        data: {
          removedChannels: result.data.removedChannels,
          remainingChannels: result.data.remainingChannels
        }
      };
    } catch (error) {
      logger.error('[OnlyMediaService] Error removing channels', error, {
        module: 'OnlyMediaService',
        function: 'removeChannels'
      });
      return { success: false, error: 'SYSTEM_ERROR' };
    }
  }

  /**
   * Get list of onlyMedia channels
   * @param {string} guildId - Guild ID
   * @returns {Promise<{success: boolean, data?: Object, error?: string}>}
   */
  async getChannelList(guildId) {
    try {
      const channelIds = await guildRepository.getChannelIds(guildId);

      return {
        success: true,
        data: { channelIds }
      };
    } catch (error) {
      logger.error('[OnlyMediaService] Error getting channel list', error, {
        module: 'OnlyMediaService',
        function: 'getChannelList'
      });
      return { success: false, error: 'SYSTEM_ERROR' };
    }
  }

  /**
   * Check if channel is onlyMedia channel
   * @param {string} guildId - Guild ID
   * @param {string} channelId - Channel ID to check
   * @returns {Promise<boolean>}
   */
  async isOnlyMediaChannel(guildId, channelId) {
    try {
      const channelIds = await guildRepository.getChannelIds(guildId);
      return channelIds.includes(channelId);
    } catch (error) {
      logger.error('[OnlyMediaService] Error checking channel', error, {
        module: 'OnlyMediaService',
        function: 'isOnlyMediaChannel',
        channelId
      });
      return false;
    }
  }
}

export const onlyMediaService = new OnlyMediaService();

