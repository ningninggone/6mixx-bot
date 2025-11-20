/**
 * Shop Cache Manager
 * Caches shop data to improve performance and reduce database queries
 */

import { COIN_CONFIG } from '../commands/coin/utils/config.js';

class ShopCache {
  constructor() {
    this.cache = new Map();
    this.ttl = COIN_CONFIG.SHOP_CACHE_TTL_MINUTES * 60 * 1000; // Convert to milliseconds
  }

  /**
   * Get cached data
   * @param {string} key - Cache key
   * @returns {any|null} - Cached data or null if expired/not found
   */
  get(key) {
    const item = this.cache.get(key);
    if (!item) return null;

    // Check if expired
    if (Date.now() - item.timestamp > this.ttl) {
      this.cache.delete(key);
      return null;
    }

    return item.data;
  }

  /**
   * Set cache data
   * @param {string} key - Cache key
   * @param {any} data - Data to cache
   */
  set(key, data) {
    this.cache.set(key, {
      data,
      timestamp: Date.now()
    });
  }

  /**
   * Delete specific cache key
   * @param {string} key - Cache key to delete
   */
  delete(key) {
    this.cache.delete(key);
  }

  /**
   * Clear cache by pattern
   * @param {string} pattern - Pattern to match (e.g., 'shop_products_')
   */
  invalidate(pattern) {
    for (const key of this.cache.keys()) {
      if (key.includes(pattern)) {
        this.cache.delete(key);
      }
    }
  }

  /**
   * Clear all cache
   */
  clear() {
    this.cache.clear();
  }

  /**
   * Get cache stats
   * @returns {object} - Cache statistics
   */
  getStats() {
    const now = Date.now();
    let validEntries = 0;
    let expiredEntries = 0;
    let totalSize = 0;

    for (const [, item] of this.cache.entries()) {
      if (now - item.timestamp > this.ttl) {
        expiredEntries++;
      } else {
        validEntries++;
        // Rough size estimation
        totalSize += JSON.stringify(item.data).length;
      }
    }

    return {
      totalEntries: this.cache.size,
      validEntries,
      expiredEntries,
      estimatedSize: `${(totalSize / 1024).toFixed(2)} KB`,
      ttl: this.ttl
    };
  }

  /**
   * Cleanup expired entries
   */
  cleanup() {
    const now = Date.now();
    const keysToDelete = [];

    for (const [key, item] of this.cache.entries()) {
      if (now - item.timestamp > this.ttl) {
        keysToDelete.push(key);
      }
    }

    keysToDelete.forEach(key => this.cache.delete(key));
  }
}

// Export singleton instance
export const shopCache = new ShopCache();

// Auto cleanup based on config
setInterval(
  () => {
    shopCache.cleanup();
  },
  COIN_CONFIG.SHOP_CACHE_CLEANUP_INTERVAL_MINUTES * 60 * 1000
);
