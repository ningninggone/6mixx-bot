/**
 * Giftcode Feature Configuration
 * Constants and settings for giftcode operations
 */

export const GIFTCODE_CONFIG = {
  // Validation limits
  MAX_CODE_LENGTH: 20,
  MIN_MAX_USES: 1,
  MAX_MAX_USES: 10000,
  MIN_COIN_AMOUNT: 1,
  MAX_COIN_AMOUNT: 999999999999, // Không giới hạn thực tế

  // Pagination
  ITEMS_PER_PAGE: 5,

  // Code validation regex
  CODE_REGEX: /^[A-Z0-9_-]+$/i,

  // Status filters
  STATUS_FILTERS: {
    ALL: 'all',
    ACTIVE: 'active',
    INACTIVE: 'inactive'
  },

  // Usage filters
  USAGE_FILTERS: {
    ALL: 'all',
    EXHAUSTED: 'exhausted',
    AVAILABLE: 'available'
  },

  // Colors for embeds
  COLORS: {
    SUCCESS: 0x00FF00,
    ERROR: 0xFF0000,
    WARNING: 0xFFFF00,
    INFO: 0x0099FF,
    PRIMARY: 0x5865F2
  }
};
