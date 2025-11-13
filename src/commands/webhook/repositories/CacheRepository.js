/**
 * CacheRepository - Cache Management
 * Handles webhook autocomplete cache
 * Singleton pattern for efficiency
 */

import { CACHE } from '../utils/constants.js';
import webhookRepository from './WebhookRepository.js';

class CacheRepository {
  constructor() {
    // Cache structure: guildId -> { webhooks: [], lastLoadedAt: number }
    this.autocompleteCache = new Map();
  }

  /**
   * Get cached webhooks for autocomplete
   * @param {string} guildId - Guild ID
   * @returns {Promise<{ success: boolean, data?: Array, error?: string }>}
   */
  async getCachedWebhooksForAutocomplete(guildId) {
    const cached = this.autocompleteCache.get(guildId);
    const now = Date.now();

    // Check cache validity
    if (cached && now - cached.lastLoadedAt < CACHE.TTL) {
      return {
        success: true,
        data: cached.webhooks
      };
    }

    // Cache miss or expired - query from repository
    const result = await webhookRepository.findForAutocomplete(guildId);
    if (!result.success) {
      return result;
    }

    // Update cache
    this.autocompleteCache.set(guildId, {
      webhooks: result.data,
      lastLoadedAt: now
    });

    return {
      success: true,
      data: result.data
    };
  }

  /**
   * Invalidate webhook autocomplete cache when webhook is created/deleted
   * @param {string} guildId - Guild ID
   * @returns {{ success: boolean }}
   */
  invalidateCache(guildId) {
    this.autocompleteCache.delete(guildId);
    return { success: true };
  }

  /**
   * Clear entire webhook autocomplete cache
   * @returns {{ success: boolean }}
   */
  clearCache() {
    this.autocompleteCache.clear();
    return { success: true };
  }

  /**
   * Get cache statistics for monitoring
   * @returns {{ success: boolean, data: Object }}
   */
  getCacheStats() {
    const stats = {
      entries: this.autocompleteCache.size,
      cache: Array.from(this.autocompleteCache.entries()).map(([guildId, data]) => ({
        guildId,
        webhookCount: data.webhooks.length,
        lastLoadedAt: new Date(data.lastLoadedAt).toISOString(),
        age: Math.floor((Date.now() - data.lastLoadedAt) / 1000 / 60) // Age in minutes
      }))
    };

    return {
      success: true,
      data: stats
    };
  }
}

// Singleton instance
const cacheRepository = new CacheRepository();
export default cacheRepository;

