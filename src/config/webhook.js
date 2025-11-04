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
  WEBHOOK_ID_REGEX: /^[a-zA-Z0-9_-]+$/, // Only letters, numbers, underscore, dash
};

// ============================================
// PERMISSION REQUIREMENTS
// ============================================
export const PERMISSIONS = {
  CREATE_WEBHOOK: ['ManageWebhooks'], // Required for creating webhooks
  SEND_VIA_WEBHOOK: [], // No special permissions needed for sending (just moderate members)
  LIST_WEBHOOKS: [], // No special permissions needed for listing (just moderate members)
  REMOVE_WEBHOOK: [], // No special permissions needed for removing own webhooks (or admin for all)
};

// ============================================
// DISCORD API CONSTANTS
// ============================================
export const DISCORD_API = {
  WEBHOOK_DELETE_ENDPOINT: 'https://discord.com/api/webhooks',
  WEBHOOK_URL_REGEX: /^https:\/\/discord\.com\/api\/webhooks\/(\d+)\/(.+)$/,
};
