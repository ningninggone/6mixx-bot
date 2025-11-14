/**
 * ValidationService - Input validation logic
 * Singleton pattern
 */

import { PermissionFlagsBits } from 'discord.js';
import { ERROR_CODES } from '../utils/constants.js';
import { validatePinContent } from '../utils/helpers.js';

class ValidationService {
  /**
   * Validate pin content
   * @param {string} content - Content to validate
   * @returns {{success: boolean, error?: string}}
   */
  validateContent(content) {
    const result = validatePinContent(content);

    if (!result.valid) {
      return {
        success: false,
        error: result.error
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
  validateBotPermissions(channel, botUser) {
    const botPerms = channel.permissionsFor(botUser);
    const requiredPerms = [
      PermissionFlagsBits.ManageMessages,
      PermissionFlagsBits.SendMessages,
      PermissionFlagsBits.ViewChannel
    ];

    const hasPermissions = requiredPerms.every((perm) => botPerms?.has(perm));

    if (!hasPermissions) {
      return {
        success: false,
        error: ERROR_CODES.MISSING_PERMISSIONS
      };
    }

    return { success: true };
  }

  /**
   * Validate if pin entry exists
   * @param {Object|null} entry - Pin entry
   * @returns {{success: boolean, error?: string}}
   */
  validatePinExists(entry) {
    if (!entry) {
      return {
        success: false,
        error: ERROR_CODES.NOT_FOUND
      };
    }

    return { success: true };
  }
}

export const validationService = new ValidationService();

