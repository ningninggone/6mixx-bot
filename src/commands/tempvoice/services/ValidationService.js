/**
 * ValidationService - Validation Logic Layer
 * Handles all validation operations for temp voice
 * Singleton pattern for efficiency
 */

import { isValidUserLimit } from '../utils/helpers.js';
import { DISCORD_TYPES } from '../utils/constants.js';
import { tempVoiceRepository } from '../repositories/index.js';

class ValidationService {
  /**
   * Validate user limit number
   * @param {number} limit - User limit
   * @returns {{ success: boolean, error?: string }}
   */
  validateUserLimit(limit) {
    if (!isValidUserLimit(limit)) {
      return {
        success: false,
        error: 'INVALID_LIMIT'
      };
    }

    return { success: true };
  }

  /**
   * Validate category channel
   * @param {Object} channel - Discord channel
   * @returns {{ success: boolean, error?: string }}
   */
  validateCategory(channel) {
    if (!channel || channel.type !== DISCORD_TYPES.GUILD_CATEGORY) {
      return {
        success: false,
        error: 'INVALID_CATEGORY'
      };
    }

    return { success: true };
  }

  /**
   * Validate member is in voice channel
   * @param {Object} member - Discord guild member
   * @returns {{ success: boolean, data?: Object, error?: string }}
   */
  validateInVoiceChannel(member) {
    const channel = member?.voice?.channel;
    if (!channel) {
      return {
        success: false,
        error: 'NOT_IN_VOICE'
      };
    }

    return {
      success: true,
      data: channel
    };
  }

  /**
   * Validate member is owner of temp voice channel
   * @param {string} guildId - Guild ID
   * @param {Object} member - Discord guild member
   * @param {string} channelId - Channel ID
   * @returns {Promise<{ success: boolean, data?: Object, error?: string }>}
   */
  async validateIsOwner(guildId, member, channelId) {
    const result = await tempVoiceRepository.findByChannelId(channelId);
    if (!result.success) {
      return result;
    }

    const tempVoice = result.data;
    if (!tempVoice || tempVoice.ownerId !== member.id) {
      return {
        success: false,
        error: 'NOT_OWNER'
      };
    }

    return {
      success: true,
      data: tempVoice
    };
  }
}

// Singleton instance
const validationService = new ValidationService();
export default validationService;
