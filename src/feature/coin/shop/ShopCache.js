/**
 * Shop Feature Cache Manager
 * Optimized cache system for shop operations
 */

import { SHOP_CONFIG } from './config.js';
import { logger } from '../../../shared/utils/logger.js';

class ShopCache {
  constructor() {
    this.cache = new Map();
    this.ttl = SHOP_CONFIG.CACHE_TTL_MINUTES * 60 * 1000; // Convert to milliseconds

    // Auto cleanup expired entries
    this.cleanupInterval = setInterval(() => {
      this.cleanup();
    }, SHOP_CONFIG.CACHE_CLEANUP_INTERVAL_MINUTES * 60 * 1000);

    logger.info('ShopCache initialized', {
      ttlMinutes: SHOP_CONFIG.CACHE_TTL_MINUTES,
      cleanupIntervalMinutes: SHOP_CONFIG.CACHE_CLEANUP_INTERVAL_MINUTES,
      module: 'ShopCache',
      function: 'constructor'
    });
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
    logger.info(`Cache expired for key: ${key}`, {
      module: 'ShopCache',
      function: 'get'
    });
      return null;
    }

    return item.data;
  }

  /**
   * Set cache data
   * @param {string} key - Cache key
   * @param {any} data - Data to cache
   * @param {number} customTtl - Custom TTL in milliseconds (optional)
   */
  set(key, data, customTtl = null) {
    const ttl = customTtl || this.ttl;

    this.cache.set(key, {
      data,
      timestamp: Date.now(),
      ttl
    });

    logger.info(`Cached data for key: ${key}`, {
      dataSize: JSON.stringify(data).length,
      module: 'ShopCache',
      function: 'set'
    });
  }

  /**
   * Delete specific cache key
   * @param {string} key - Cache key to delete
   */
  delete(key) {
    const deleted = this.cache.delete(key);
    if (deleted) {
      logger.debug(`Deleted cache key: ${key}`, {
        module: 'ShopCache',
        function: 'delete'
      });
    }
    return deleted;
  }

  /**
   * Clear all cache
   */
  clear() {
    const size = this.cache.size;
    this.cache.clear();
    logger.info(`Cleared all shop cache (${size} entries)`, {
      module: 'ShopCache',
      function: 'clear'
    });
  }

  /**
   * Invalidate cache by pattern
   * @param {string} pattern - Pattern to match (supports wildcards)
   */
  invalidate(pattern) {
    let deletedCount = 0;
    for (const key of this.cache.keys()) {
      if (this.matchesPattern(key, pattern)) {
        this.cache.delete(key);
        deletedCount++;
      }
    }

    logger.info(`Invalidated ${deletedCount} cache entries with pattern: ${pattern}`, {
      module: 'ShopCache',
      function: 'invalidate'
    });
  }

  /**
   * Check if key matches pattern (simple wildcard support)
   * @param {string} key - Cache key
   * @param {string} pattern - Pattern with * wildcards
   * @returns {boolean}
   */
  matchesPattern(key, pattern) {
    // Convert pattern to regex
    const regexPattern = pattern
      .replace(/\*/g, '.*')
      .replace(/\?/g, '.');
    const regex = new RegExp(`^${regexPattern}$`);
    return regex.test(key);
  }

  /**
   * Get cache statistics
   * @returns {Object} Cache stats
   */
  getStats() {
    const now = Date.now();
    let validEntries = 0;
    let expiredEntries = 0;
    let totalSize = 0;

    for (const [, item] of this.cache.entries()) {
      if (now - item.timestamp > item.ttl) {
        expiredEntries++;
      } else {
        validEntries++;
        totalSize += JSON.stringify(item.data).length;
      }
    }

    return {
      totalEntries: this.cache.size,
      validEntries,
      expiredEntries,
      totalSizeBytes: totalSize,
      ttlMinutes: SHOP_CONFIG.CACHE_TTL_MINUTES
    };
  }

  /**
   * Cleanup expired entries
   */
  cleanup() {
    const now = Date.now();
    let cleanedCount = 0;

    for (const [key, item] of this.cache.entries()) {
      if (now - item.timestamp > item.ttl) {
        this.cache.delete(key);
        cleanedCount++;
      }
    }

    if (cleanedCount > 0) {
      logger.info(`Cleaned up ${cleanedCount} expired cache entries`, {
        module: 'ShopCache',
        function: 'cleanup'
      });
    }
  }

  /**
   * Destroy cache and cleanup interval
   */
  destroy() {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
    }
    this.clear();
    logger.info('ShopCache destroyed', {
      module: 'ShopCache',
      function: 'destroy'
    });
  }
}

// Singleton instance
export const shopCache = new ShopCache();
