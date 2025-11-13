/**
 * Webhook Module Helper Functions
 * Pure utility functions without side effects
 */

import { VALIDATION, CACHE } from './constants.js';

/**
 * Parse name from camelCase to spaced words
 * @param {string} name - Name to parse (e.g., "CảnhSátTrưởng")
 * @returns {string} Parsed name (e.g., "Cảnh Sát Trưởng")
 */
export function parseName(name) {
  if (!name || typeof name !== 'string') return name;

  // Split camelCase into spaced words
  return name.replace(/([a-z])([A-Z])/g, '$1 $2');
}

/**
 * Validate webhook ID format
 * @param {string} webhookId - Webhook ID to validate
 * @returns {boolean} True if valid
 */
export function validateWebhookId(webhookId) {
  if (!webhookId || typeof webhookId !== 'string') return false;

  return (
    webhookId.length > 0 &&
    webhookId.length <= VALIDATION.MAX_WEBHOOK_ID_LENGTH &&
    VALIDATION.WEBHOOK_ID_REGEX.test(webhookId)
  );
}

/**
 * Validate avatar URL format
 * @param {string} avatarUrl - Avatar URL to validate
 * @returns {boolean} True if valid URL format
 */
export function validateAvatarUrl(avatarUrl) {
  if (!avatarUrl || typeof avatarUrl !== 'string') return false;

  try {
    const url = new URL(avatarUrl);
    // Only allow http/https protocols
    return VALIDATION.URL_PROTOCOLS.includes(url.protocol);
  } catch {
    return false;
  }
}

/**
 * Format webhook list for display
 * Splits into chunks that fit Discord embed field limits
 * @param {Array} webhooks - Array of webhook documents
 * @returns {Array<string>} Array of formatted strings for embed fields
 */
export function formatWebhookList(webhooks) {
  if (!Array.isArray(webhooks) || webhooks.length === 0) {
    return ['Không có webhook nào.'];
  }

  const lines = webhooks.map(webhook => `\`${webhook.webhookId}\` - ${webhook.name}`);

  // Split into chunks if too many (Discord embed field limit is 1024 chars)
  const chunks = [];
  let currentChunk = '';

  for (const line of lines) {
    if (currentChunk.length + line.length + 1 > CACHE.BUFFER_LENGTH) {
      // Leave some buffer
      if (currentChunk) {
        chunks.push(currentChunk.trim());
        currentChunk = line;
      } else {
        chunks.push(line); // Single long line
      }
    } else {
      currentChunk += (currentChunk ? '\n' : '') + line;
    }
  }

  if (currentChunk) {
    chunks.push(currentChunk.trim());
  }

  return chunks;
}

/**
 * Extract webhook ID and token from Discord webhook URL
 * @param {string} webhookUrl - Full webhook URL
 * @returns {{ webhookId: string, webhookToken: string } | null}
 */
export function parseWebhookUrl(webhookUrl) {
  if (!webhookUrl || typeof webhookUrl !== 'string') {
    return null;
  }

  const match = webhookUrl.match(/^https:\/\/discord\.com\/api\/webhooks\/(\d+)\/(.+)$/);
  if (!match) {
    return null;
  }

  return {
    webhookId: match[1],
    webhookToken: match[2]
  };
}

