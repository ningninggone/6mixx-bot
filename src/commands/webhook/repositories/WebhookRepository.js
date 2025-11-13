/**
 * WebhookRepository - Data Access Layer
 * Handles all database operations for webhooks
 * Singleton pattern for efficiency
 */

import { Webhook } from '../../../database/models/Webhook.js';

class WebhookRepository {
  /**
   * Find webhook by ID and guild ID
   * @param {string} webhookId - Webhook ID
   * @param {string} guildId - Guild ID
   * @returns {Promise<{ success: boolean, data?: Object, error?: string }>}
   */
  async findByIdAndGuild(webhookId, guildId) {
    try {
      const webhook = await Webhook.findOne({
        webhookId: webhookId.trim(),
        guildId
      }).lean();

      return {
        success: true,
        data: webhook
      };
    } catch (error) {
      console.error('❌ [WebhookRepository] Error finding webhook:', error);
      return {
        success: false,
        error: 'Database query failed'
      };
    }
  }

  /**
   * Find all webhooks for a guild
   * @param {string} guildId - Guild ID
   * @param {Object} options - Query options (sort, limit, etc.)
   * @returns {Promise<{ success: boolean, data?: Array, error?: string }>}
   */
  async findByGuild(guildId, options = {}) {
    try {
      const query = Webhook.find({ guildId });

      if (options.sort) {
        query.sort(options.sort);
      }

      if (options.limit) {
        query.limit(options.limit);
      }

      const webhooks = await query.lean();

      return {
        success: true,
        data: webhooks
      };
    } catch (error) {
      console.error('❌ [WebhookRepository] Error finding guild webhooks:', error);
      return {
        success: false,
        error: 'Database query failed'
      };
    }
  }

  /**
   * Create a new webhook
   * @param {Object} webhookData - Webhook data to save
   * @returns {Promise<{ success: boolean, data?: Object, error?: string }>}
   */
  async create(webhookData) {
    try {
      const webhook = new Webhook(webhookData);
      const savedWebhook = await webhook.save();

      return {
        success: true,
        data: savedWebhook
      };
    } catch (error) {
      console.error('❌ [WebhookRepository] Error creating webhook:', error);
      return {
        success: false,
        error: 'Failed to save webhook'
      };
    }
  }

  /**
   * Delete webhook by document ID
   * @param {string} webhookDocId - MongoDB document _id
   * @returns {Promise<{ success: boolean, data?: Object, error?: string }>}
   */
  async deleteById(webhookDocId) {
    try {
      const result = await Webhook.deleteOne({ _id: webhookDocId });

      return {
        success: true,
        data: result
      };
    } catch (error) {
      console.error('❌ [WebhookRepository] Error deleting webhook:', error);
      return {
        success: false,
        error: 'Failed to delete webhook'
      };
    }
  }

  /**
   * Find webhooks for autocomplete (only necessary fields)
   * @param {string} guildId - Guild ID
   * @returns {Promise<{ success: boolean, data?: Array, error?: string }>}
   */
  async findForAutocomplete(guildId) {
    try {
      const webhooks = await Webhook.find({ guildId })
        .select('webhookId name')
        .sort({ webhookId: 1 })
        .lean();

      return {
        success: true,
        data: webhooks
      };
    } catch (error) {
      console.error('❌ [WebhookRepository] Error finding webhooks for autocomplete:', error);
      return {
        success: false,
        error: 'Database query failed'
      };
    }
  }
}

// Singleton instance
const webhookRepository = new WebhookRepository();
export default webhookRepository;

