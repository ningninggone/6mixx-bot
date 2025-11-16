/**
 * ValidationService - Validation Logic Layer
 * Handles all validation operations for webhooks
 * Singleton pattern for efficiency
 */

import { validateWebhookId, validateAvatarUrl } from '../utils/helpers.js';
import { DISCORD_API } from '../utils/constants.js';
import { webhookRepository } from '../repositories/index.js';
import { hasAdministratorPermission } from '../../../utils/checkPermissions.js';

class ValidationService {
  /**
   * Validate webhook ID format
   * @param {string} webhookId - Webhook ID to validate
   * @returns {{ success: boolean, error?: string }}
   */
  validateWebhookId(webhookId) {
    if (!validateWebhookId(webhookId)) {
      return {
        success: false,
        error: 'INVALID_WEBHOOK_ID'
      };
    }

    return { success: true };
  }

  /**
   * Validate avatar URL format
   * @param {string} avatarUrl - Avatar URL to validate
   * @returns {{ success: boolean, error?: string }}
   */
  validateAvatarUrl(avatarUrl) {
    if (!validateAvatarUrl(avatarUrl)) {
      return {
        success: false,
        error: 'INVALID_AVATAR_URL'
      };
    }

    return { success: true };
  }

  /**
   * Check if webhook ID already exists in guild
   * @param {string} webhookId - Webhook ID to check
   * @param {string} guildId - Guild ID
   * @returns {Promise<{ success: boolean, exists?: boolean, error?: string }>}
   */
  async checkWebhookExists(webhookId, guildId) {
    const result = await webhookRepository.findByIdAndGuild(webhookId, guildId);
    if (!result.success) {
      return result;
    }

    return {
      success: true,
      exists: !!result.data
    };
  }

  /**
   * Validate bot permissions in channel
   * @param {Object} channel - Discord channel
   * @param {Object} botMember - Bot guild member
   * @returns {{ success: boolean, error?: string }}
   */
  validateBotChannelPermissions(channel, botMember) {
    const permissions = channel.permissionsFor(botMember);
    const hasRequiredPerms = permissions?.has(['ManageWebhooks', 'ViewChannel']);

    if (!hasRequiredPerms) {
      return {
        success: false,
        error: 'MISSING_PERMISSIONS_CHANNEL'
      };
    }

    return { success: true };
  }

  /**
   * Validate user can remove webhook (is creator or admin)
   * @param {Object} webhookData - Webhook document
   * @param {Object} member - Discord guild member
   * @returns {{ success: boolean, error?: string }}
   */
  validateCanRemoveWebhook(webhookData, member) {
    const isCreator = webhookData.createdBy === member.user.id;
    const isAdmin = hasAdministratorPermission(member);

    if (!isCreator && !isAdmin) {
      return {
        success: false,
        error: 'INSUFFICIENT_PERMISSION_REMOVE'
      };
    }

    return { success: true };
  }

  /**
   * Parse Discord API error code
   * @param {Error} error - Error from Discord API
   * @returns {string} Error code
   */
  parseDiscordError(error) {
    if (error.code === DISCORD_API.HTTP_STATUS.MAX_WEBHOOKS) {
      return 'MAX_WEBHOOKS_REACHED';
    }

    if (error.code === DISCORD_API.HTTP_STATUS.MISSING_PERMISSIONS) {
      return 'MISSING_PERMISSIONS_CHANNEL';
    }

    return 'CANNOT_CREATE_WEBHOOK';
  }
}

// Singleton instance
const validationService = new ValidationService();
export default validationService;
