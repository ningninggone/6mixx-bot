/**
 * Webhook System Configuration
 * Validation rules, constants, and config values for webhook system
 */

// ============================================
// VALIDATION RULES
// ============================================
export const VALIDATION = {
  MAX_WEBHOOKS_PER_CHANNEL: 15, // Discord limit
  MAX_NAME_LENGTH: 80, // Discord webhook name limit
  MAX_WEBHOOK_ID_LENGTH: 50,
  WEBHOOK_ID_REGEX: /^[a-zA-Z0-9_-]+$/ // Only letters, numbers, underscore, dash
};

// ============================================
// PERMISSION REQUIREMENTS
// ============================================
export const PERMISSIONS = {
  CREATE_WEBHOOK: ['ManageWebhooks'], // Required for creating webhooks
  SEND_VIA_WEBHOOK: [], // No special permissions needed for sending (just moderate members)
  LIST_WEBHOOKS: [], // No special permissions needed for listing (just moderate members)
  REMOVE_WEBHOOK: [] // No special permissions needed for removing own webhooks (or admin for all)
};

// ============================================
// DISCORD API CONSTANTS
// ============================================
export const DISCORD_API = {
  WEBHOOK_DELETE_ENDPOINT: 'https://discord.com/api/webhooks',
  WEBHOOK_URL_REGEX: /^https:\/\/discord\.com\/api\/webhooks\/(\d+)\/(.+)$/
};

// ============================================
// ADDITIONAL CONSTANTS (from original constants.js)
// ============================================
export const CACHE = {
  TTL: 5 * 60 * 1000, // 5 minutes
  MAX_FIELD_LENGTH: 1024, // Discord embed field limit
  BUFFER_LENGTH: 1000 // Buffer for field splitting
};

export const EMBED_LIMITS = {
  MAX_FIELDS: 25,
  MAX_WEBHOOKS_DETAILED: 10
};

export const URL_PROTOCOLS = ['http:', 'https:'];

export const HTTP_STATUS = {
  SUCCESS: 204,
  NOT_FOUND: 404,
  FORBIDDEN: 403,
  MAX_WEBHOOKS: 30007,
  MISSING_PERMISSIONS: 50013
};

