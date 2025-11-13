/**
 * Webhook Module Constants
 * Centralized constants for webhook system
 */

// ============================================
// VALIDATION CONSTANTS
// ============================================
export const VALIDATION = {
  MAX_WEBHOOKS_PER_CHANNEL: 15, // Discord limit
  MAX_NAME_LENGTH: 80, // Discord webhook name limit
  MAX_WEBHOOK_ID_LENGTH: 50,
  WEBHOOK_ID_REGEX: /^[a-zA-Z0-9_-]+$/, // Only letters, numbers, underscore, dash
  URL_PROTOCOLS: ['http:', 'https:']
};

// ============================================
// CACHE SETTINGS
// ============================================
export const CACHE = {
  TTL: 5 * 60 * 1000, // 5 minutes
  MAX_FIELD_LENGTH: 1024, // Discord embed field limit
  BUFFER_LENGTH: 1000 // Buffer for field splitting
};

// ============================================
// DISCORD API CONSTANTS
// ============================================
export const DISCORD_API = {
  WEBHOOK_DELETE_ENDPOINT: 'https://discord.com/api/webhooks',
  WEBHOOK_URL_REGEX: /^https:\/\/discord\.com\/api\/webhooks\/(\d+)\/(.+)$/,
  HTTP_STATUS: {
    SUCCESS: 204,
    NOT_FOUND: 404,
    FORBIDDEN: 403,
    MAX_WEBHOOKS: 30007,
    MISSING_PERMISSIONS: 50013
  }
};

// ============================================
// EMBED LIMITS
// ============================================
export const EMBED_LIMITS = {
  MAX_FIELDS: 25,
  MAX_WEBHOOKS_DETAILED: 10
};

// ============================================
// PERMISSION REQUIREMENTS
// ============================================
export const PERMISSIONS = {
  CREATE_WEBHOOK: ['ManageWebhooks'],
  BOT_CHANNEL_PERMISSIONS: ['ManageWebhooks', 'ViewChannel']
};

