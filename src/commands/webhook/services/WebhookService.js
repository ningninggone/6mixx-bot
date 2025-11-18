/**
 * WebhookService - Business Logic Layer
 * Handles webhook operations with Discord API
 * Singleton pattern for efficiency
 */

import { DISCORD_API } from '../utils/constants.js';
import { parseWebhookUrl } from '../utils/helpers.js';
import { logger } from '../../../utils/logger.js';

class WebhookService {
  /**
   * Create a Discord webhook
   * @param {Object} channel - Discord channel
   * @param {string} name - Webhook name
   * @param {string} avatarUrl - Avatar URL
   * @param {string} reason - Audit log reason
   * @returns {Promise<{ success: boolean, data?: Object, error?: string, errorCode?: string }>}
   */
  async createDiscordWebhook(channel, name, avatarUrl, reason) {
    try {
      const webhook = await channel.createWebhook({
        name,
        avatar: avatarUrl,
        reason
      });

      return {
        success: true,
        data: webhook
      };
    } catch (error) {
      logger.error('❌ [WebhookService] Error creating Discord webhook', error, {
        module: 'WebhookService',
        function: 'createDiscordWebhook',
        channelId: channel?.id
      });
      return {
        success: false,
        error: 'Failed to create Discord webhook',
        errorCode: error.code
      };
    }
  }

  /**
   * Delete webhook from Discord API
   * @param {string} webhookUrl - Full webhook URL
   * @returns {Promise<{ success: boolean, error?: string }>}
   */
  async deleteDiscordWebhook(webhookUrl) {
    try {
      const parsed = parseWebhookUrl(webhookUrl);
      if (!parsed) {
        logger.error('❌ [WebhookService] Invalid webhook URL format', null, {
          module: 'WebhookService',
          function: 'deleteDiscordWebhook',
          webhookUrl
        });
        return {
          success: false,
          error: 'Invalid webhook URL format'
        };
      }

      const { webhookId, webhookToken } = parsed;
      const deleteUrl = `${DISCORD_API.WEBHOOK_DELETE_ENDPOINT}/${webhookId}/${webhookToken}`;

      const response = await fetch(deleteUrl, {
        method: 'DELETE'
      });

      // Discord returns 204 on success, 404 if webhook doesn't exist
      // Both are acceptable outcomes
      if (
        response.status === DISCORD_API.HTTP_STATUS.SUCCESS ||
        response.status === DISCORD_API.HTTP_STATUS.NOT_FOUND
      ) {
        return { success: true };
      }

      // Log other error codes but don't throw
      if (!response.ok) {
        logger.warn('⚠️ [WebhookService] Failed to delete webhook from Discord API', null, {
          module: 'WebhookService',
          function: 'deleteDiscordWebhook',
          status: response.status
        });
      }

      return {
        success: false,
        error: `HTTP ${response.status}`
      };
    } catch (error) {
      logger.error('❌ [WebhookService] Error deleting Discord webhook', error, {
        module: 'WebhookService',
        function: 'deleteDiscordWebhook'
      });
      return {
        success: false,
        error: 'Network error'
      };
    }
  }

  /**
   * Send message via webhook
   * @param {string} webhookUrl - Webhook URL
   * @param {Object} payload - Message payload
   * @returns {Promise<{ success: boolean, error?: string }>}
   */
  async sendWebhookMessage(webhookUrl, payload) {
    try {
      if (!webhookUrl || !payload) {
        return {
          success: false,
          error: 'Missing webhook URL or payload'
        };
      }

      const response = await fetch(webhookUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        logger.error('❌ [WebhookService] Webhook send failed', null, {
          module: 'WebhookService',
          function: 'sendWebhookMessage',
          status: response.status,
          statusText: response.statusText
        });
        return {
          success: false,
          error: `HTTP ${response.status}`
        };
      }

      return { success: true };
    } catch (error) {
      logger.error('❌ [WebhookService] Error sending webhook message', error, {
        module: 'WebhookService',
        function: 'sendWebhookMessage'
      });
      return {
        success: false,
        error: 'Network error'
      };
    }
  }
}

// Singleton instance
const webhookService = new WebhookService();
export default webhookService;

