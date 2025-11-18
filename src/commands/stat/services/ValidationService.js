/**
 * Validation Service for Stat Module
 * Handles all validation logic
 */

import { ChannelType } from 'discord.js';
import { logger } from '../../../utils/logger.js';

class ValidationService {
  /**
   * Validate category exists and is correct type
   * @param {Object} client - Discord client
   * @param {string} categoryId - Category ID to validate
   * @returns {Promise<{ success: boolean, data?: Object, error?: string }>}
   */
  async validateCategory(client, categoryId) {
    try {
      const category = await client.channels.fetch(categoryId).catch(() => null);

      if (!category) {
        return {
          success: false,
          error: 'Category not found'
        };
      }

      if (category.type !== ChannelType.GuildCategory) {
        return {
          success: false,
          error: 'Invalid category type'
        };
      }

      return {
        success: true,
        data: category
      };
    } catch (error) {
      logger.error('❌ [ValidationService] Error validating category', error, {
        module: 'ValidationService',
        function: 'validateCategory',
        categoryId
      });
      return {
        success: false,
        error: 'Failed to validate category'
      };
    }
  }

  /**
   * Validate bot has required permissions in category
   * @param {Object} category - Discord category channel
   * @param {Object} client - Discord client
   * @returns {boolean} True if bot has ManageChannels permission
   */
  validateBotPermissions(category, client) {
    return category.permissionsFor(client.user)?.has(['ManageChannels']) || false;
  }

  /**
   * Validate role exists in guild
   * @param {Object} guild - Discord guild
   * @param {string} roleId - Role ID to validate
   * @returns {{ success: boolean, data?: Object, error?: string }}
   */
  validateRole(guild, roleId) {
    const role = guild.roles.cache.get(roleId);

    if (!role) {
      return {
        success: false,
        error: 'Role not found'
      };
    }

    return {
      success: true,
      data: role
    };
  }
}

// Singleton instance
const validationService = new ValidationService();
export default validationService;

