import { ChannelType } from 'discord.js';
import { hasAdministratorPermission } from '../../../utils/checkPermissions.js';

/**
 * ValidationService - Input validation logic
 * Singleton pattern
 */
class ValidationService {
  /**
   * Validate administrator permission
   * @param {Object} member - Discord member
   * @returns {{success: boolean, error?: string}}
   */
  validateAdminPermission(member) {
    if (!hasAdministratorPermission(member)) {
      return {
        success: false,
        error: 'PERMISSION_DENIED'
      };
    }
    return { success: true };
  }

  /**
   * Validate channel exists and is correct type
   * @param {Object} channel - Discord channel
   * @returns {{success: boolean, error?: string}}
   */
  validateChannel(channel) {
    if (!channel) {
      return {
        success: false,
        error: 'CHANNEL_NOT_FOUND'
      };
    }

    // Check channel type (Text or Announcement)
    if (
      channel.type !== ChannelType.GuildText &&
      channel.type !== ChannelType.GuildAnnouncement
    ) {
      return {
        success: false,
        error: 'INVALID_CHANNEL_TYPE'
      };
    }

    return { success: true };
  }

  /**
   * Validate subcommand
   * @param {string} subcommand - Subcommand to validate
   * @param {string[]} validSubcommands - Valid subcommands
   * @returns {{success: boolean, error?: string}}
   */
  validateSubcommand(subcommand, validSubcommands) {
    if (!subcommand || !validSubcommands.includes(subcommand)) {
      return {
        success: false,
        error: 'INVALID_SUBCOMMAND'
      };
    }
    return { success: true };
  }
}

export const validationService = new ValidationService();

