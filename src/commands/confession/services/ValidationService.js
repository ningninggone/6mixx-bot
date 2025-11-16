/**
 * ValidationService - Input validation logic
 * Singleton pattern
 */

import { ChannelType } from 'discord.js';
import { hasAdministratorPermission } from '../../../utils/checkPermissions.js';
import { ERROR_CODES, LIMITS } from '../utils/config.js';

class ValidationService {
  /**
   * Validate required fields
   * @param {Object} data - Data to validate
   * @param {Array<string>} required - Required field names
   * @returns {{success: boolean, error?: string, missing?: Array}}
   */
  validateRequired(data, required) {
    const missing = required.filter(field => !data[field]);

    if (missing.length > 0) {
      return {
        success: false,
        error: ERROR_CODES.MISSING_ARGS,
        missing
      };
    }

    return { success: true };
  }

  /**
   * Validate administrator permission
   * @param {Object} member - Discord member
   * @returns {{success: boolean, error?: string}}
   */
  validateAdminPermission(member) {
    if (!hasAdministratorPermission(member)) {
      return {
        success: false,
        error: ERROR_CODES.PERMISSION_DENIED
      };
    }

    return { success: true };
  }

  /**
   * Validate confession ID
   * @param {number} confessionId - Confession ID
   * @returns {{success: boolean, error?: string}}
   */
  validateConfessionId(confessionId) {
    if (isNaN(confessionId) || confessionId < 1) {
      return {
        success: false,
        error: ERROR_CODES.INVALID_ID
      };
    }

    return { success: true };
  }

  /**
   * Validate page number
   * @param {number} page - Page number
   * @returns {{success: boolean, error?: string}}
   */
  validatePageNumber(page) {
    if (isNaN(page) || page < 1) {
      return {
        success: false,
        error: ERROR_CODES.INVALID_PAGE
      };
    }

    return { success: true };
  }

  /**
   * Validate content
   * @param {string} content - Content to validate
   * @param {number} maxLength - Max length
   * @returns {{success: boolean, error?: string}}
   */
  validateContent(content, maxLength = LIMITS.CONTENT_MAX_LENGTH) {
    if (!content || content.trim().length === 0) {
      return {
        success: false,
        error: ERROR_CODES.INVALID_CONTENT
      };
    }

    if (content.length > maxLength) {
      return {
        success: false,
        error: ERROR_CODES.INVALID_CONTENT
      };
    }

    return { success: true };
  }

  /**
   * Validate channel exists and is forum channel
   * @param {Object} channel - Discord channel
   * @returns {{success: boolean, error?: string}}
   */
  validateForumChannel(channel) {
    if (!channel) {
      return {
        success: false,
        error: ERROR_CODES.NOT_FOUND_CHANNEL
      };
    }

    if (channel.type !== ChannelType.GuildForum) {
      return {
        success: false,
        error: ERROR_CODES.INVALID_CHANNEL_TYPE
      };
    }

    return { success: true };
  }

  /**
   * Validate channel exists and is text-based
   * @param {Object} channel - Discord channel
   * @returns {{success: boolean, error?: string}}
   */
  validateTextChannel(channel) {
    if (!channel) {
      return {
        success: false,
        error: ERROR_CODES.NOT_FOUND_CHANNEL
      };
    }

    if (!channel.isTextBased() || channel.type === ChannelType.DM) {
      return {
        success: false,
        error: ERROR_CODES.INVALID_CHANNEL_TYPE
      };
    }

    return { success: true };
  }

  /**
   * Validate bot permissions in channel
   * @param {Object} channel - Discord channel
   * @param {Object} botUser - Bot user
   * @param {Array<string>} requiredPermissions - Required permissions
   * @returns {{success: boolean, error?: string}}
   */
  validateBotPermissions(channel, botUser, requiredPermissions) {
    const permissions = channel.permissionsFor(botUser);

    if (!permissions || !permissions.has(requiredPermissions)) {
      return {
        success: false,
        error: ERROR_CODES.MISSING_PERMISSIONS
      };
    }

    return { success: true };
  }

  /**
   * Validate confession config exists
   * @param {Object} config - Confession config
   * @returns {{success: boolean, error?: string}}
   */
  validateConfig(config) {
    if (!config || !config.approvalChannelId || !config.postThreadChannelId) {
      return {
        success: false,
        error: ERROR_CODES.NOT_SETUP
      };
    }

    return { success: true };
  }

  /**
   * Validate user authorization
   * @param {string} userId - User ID to check
   * @param {string} expectedUserId - Expected user ID
   * @returns {{success: boolean, error?: string}}
   */
  validateUserAuthorization(userId, expectedUserId) {
    if (userId !== expectedUserId) {
      return {
        success: false,
        error: ERROR_CODES.NOT_AUTHORIZED
      };
    }

    return { success: true };
  }
}

export const validationService = new ValidationService();

