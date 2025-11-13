/**
 * ValidationService - Input validation logic for tickets
 * Singleton pattern
 *
 * Responsibilities:
 * - Validate permissions
 * - Validate input parameters
 * - Validate channel/category configurations
 */

import { ChannelType, PermissionFlagsBits } from 'discord.js';
import { ERROR_CODES, VALIDATION } from '../utils/constants.js';

class ValidationService {
  /**
   * Validate channel exists and is text-based
   * @param {Object} channel - Discord channel
   * @returns {{success: boolean, error?: string}}
   */
  validateChannel(channel) {
    if (!channel) {
      return {
        success: false,
        error: ERROR_CODES.NOT_FOUND
      };
    }

    if (!channel.isTextBased() || channel.type === ChannelType.DM) {
      return {
        success: false,
        error: ERROR_CODES.INVALID_INPUT
      };
    }

    return { success: true };
  }

  /**
   * Validate category exists and is correct type
   * @param {Object} category - Discord category
   * @returns {{success: boolean, error?: string}}
   */
  validateCategory(category) {
    if (!category || category.type !== ChannelType.GuildCategory) {
      return {
        success: false,
        error: ERROR_CODES.NOT_FOUND
      };
    }

    return { success: true };
  }

  /**
   * Validate bot permissions in channel
   * @param {Object} channel - Discord channel
   * @param {Object} botUser - Bot user
   * @returns {{success: boolean, error?: string}}
   */
  validateChannelPermissions(channel, botUser) {
    const permissions = channel.permissionsFor(botUser);
    if (!permissions || !permissions.has(['SendMessages', 'ViewChannel'])) {
      return {
        success: false,
        error: ERROR_CODES.PERMISSION_DENIED
      };
    }

    return { success: true };
  }

  /**
   * Validate bot permissions in category
   * @param {Object} category - Discord category
   * @param {Object} botMember - Bot member
   * @returns {{success: boolean, error?: string}}
   */
  validateCategoryPermissions(category, botMember) {
    const permissions = category.permissionsFor(botMember);
    if (!permissions || !permissions.has(PermissionFlagsBits.ManageChannels)) {
      return {
        success: false,
        error: ERROR_CODES.PERMISSION_DENIED
      };
    }

    return { success: true };
  }

  /**
   * Validate setup arguments
   * @param {Array} args - Command arguments
   * @returns {{success: boolean, error?: string, data?: Object}}
   */
  validateSetupArgs(args) {
    if (!args || args.length < 2) {
      return {
        success: false,
        error: ERROR_CODES.INVALID_INPUT
      };
    }

    return {
      success: true,
      data: {
        channelId: args[0],
        categoryId: args[1]
      }
    };
  }

  /**
   * Validate page number
   * @param {number} page - Page number
   * @param {number} totalPages - Total pages
   * @returns {{success: boolean, error?: string}}
   */
  validatePage(page, totalPages) {
    if (page < VALIDATION.MIN_PAGE) {
      return {
        success: false,
        error: ERROR_CODES.INVALID_INPUT,
        details: { page, totalPages }
      };
    }

    if (page > totalPages && totalPages > 0) {
      return {
        success: false,
        error: ERROR_CODES.INVALID_INPUT,
        details: { page, totalPages }
      };
    }

    return { success: true };
  }

  /**
   * Validate ticket config exists
   * @param {Object} config - Ticket config
   * @param {string} type - Config type ('report' or 'feedback')
   * @returns {{success: boolean, error?: string}}
   */
  validateTicketConfig(config, type) {
    if (!config) {
      return {
        success: false,
        error: ERROR_CODES.NOT_SETUP
      };
    }

    if (type === 'report') {
      if (!config.reportChannelId || !config.reportCategoryId) {
        return {
          success: false,
          error: ERROR_CODES.NOT_SETUP
        };
      }
    } else if (type === 'feedback') {
      if (!config.feedbackChannelId || !config.feedbackCategoryId) {
        return {
          success: false,
          error: ERROR_CODES.NOT_SETUP
        };
      }
    }

    return { success: true };
  }

  /**
   * Validate ticket status
   * @param {Object} ticket - Ticket object
   * @param {string} expectedStatus - Expected status
   * @returns {{success: boolean, error?: string}}
   */
  validateTicketStatus(ticket, expectedStatus) {
    if (!ticket) {
      return {
        success: false,
        error: ERROR_CODES.NOT_FOUND
      };
    }

    if (ticket.status !== expectedStatus) {
      return {
        success: false,
        error: ERROR_CODES.ALREADY_CLOSED
      };
    }

    return { success: true };
  }

  /**
   * Validate user authorization for button interaction
   * @param {string} userId - User ID from interaction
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
