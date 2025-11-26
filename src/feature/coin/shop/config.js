/**
 * Shop Feature Configuration
 * Constants for shop operations
 */

import { EMBED_COLOR } from '../../../shared/constants/colors.js';

export const SHOP_CONFIG = {
  // UI Configuration
  PRODUCTS_PER_PAGE: 5, // Products per page (shop & inventory)

  // Cache Configuration
  CACHE_CLEANUP_INTERVAL_MINUTES: 5, // Cleanup interval

  // Cache TTL for specific data types (in milliseconds)
  CACHE_TTL: {
    CATEGORIES_MS: 30 * 60 * 1000, // 30 minutes
    SUBCATEGORIES_MS: 15 * 60 * 1000, // 15 minutes
    PRODUCTS_MS: 10 * 60 * 1000, // 10 minutes
    VERSIONS_MS: 20 * 60 * 1000 // 20 minutes
  },

  // Navigation Configuration
  AUTO_CANCEL_TIMEOUT: 30000, // 30 seconds for confirmations

  // Animation Configuration
  VERSION_REVEAL_DELAY_MS: 500, // 0.5 seconds between version reveals

  // UI Limits
  MAX_SELECT_LABEL_LENGTH: 100, // Maximum length for select menu labels
  SELECT_LABEL_TRUNCATE_LENGTH: 97, // Truncate to this length + '...'

  // Colors - Common colors from shared constants, feature-specific colors here
  COLORS: {
    // Common colors (used across features)
    ...EMBED_COLOR,

    // Shop feature-specific colors
    PRIMARY: 0xFF6B9D,
    BUY_SUCCESS: 0x00FF00,
    SHOP_EMBED: 0xFF6B9D,
    BALO_EMBED: 0x0099FF
  }
};
