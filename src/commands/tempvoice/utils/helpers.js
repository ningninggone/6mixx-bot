/**
 * Temp Voice Module Helper Functions
 * Pure utility functions without side effects
 */

import { CHANNEL_NAME, LIMITS } from './constants.js';

/**
 * Generate default channel name for a user
 * @param {string} username - User's username
 * @returns {string} Default channel name
 */
export function getDefaultChannelName(username) {
  return CHANNEL_NAME.DEFAULT_PREFIX + username;
}

/**
 * Parse user limit from string
 * @param {string} input - User input string
 * @returns {number|null} Parsed limit or null if invalid
 */
export function parseUserLimit(input) {
  if (!input || input.trim() === '') return null;

  const limit = parseInt(input, 10);

  if (isNaN(limit)) return null;
  if (limit < 0) return null;
  if (limit > 99) return null;

  return limit === 0 ? null : limit;
}

/**
 * Check if a user limit value is valid
 * @param {number|null} limit - User limit to validate
 * @returns {boolean} True if valid
 */
export function isValidUserLimit(limit) {
  if (limit === null) return true; // null means no limit
  if (typeof limit !== 'number') return false;
  if (isNaN(limit)) return false; // NaN is not valid
  if (limit < LIMITS.MIN_USER_LIMIT || limit > LIMITS.MAX_USER_LIMIT) return false;
  return true;
}

/**
 * Sanitize channel name (trim and limit length)
 * @param {string} name - Raw channel name
 * @returns {string} Sanitized channel name
 */
export function sanitizeChannelName(name) {
  if (!name || typeof name !== 'string') return '';

  const trimmed = name.trim();
  if (trimmed.length > LIMITS.MAX_NAME_LENGTH) {
    return trimmed.substring(0, LIMITS.MAX_NAME_LENGTH);
  }

  return trimmed;
}

/**
 * Extract mentioned user IDs and role IDs from a Discord message
 * @param {Object} message - Discord message object
 * @returns {{ userIds: string[], roleIds: string[] }}
 */
export function extractMentionedIds(message) {
  const userIds = [];
  const roleIds = [];

  // Extract user mentions
  if (message.mentions?.users) {
    message.mentions.users.forEach(user => {
      userIds.push(user.id);
    });
  }

  // Extract role mentions
  if (message.mentions?.roles) {
    message.mentions.roles.forEach(role => {
      roleIds.push(role.id);
    });
  }

  return { userIds, roleIds };
}

/**
 * Format trusted users and roles list for display
 * @param {string[]} userIds - Array of user IDs
 * @param {string[]} roleIds - Array of role IDs
 * @returns {string} Formatted list
 */
export function formatTrustedList(userIds = [], roleIds = []) {
  const parts = [];

  if (userIds.length > 0) {
    const userMentions = userIds.map(id => `<@${id}>`).join(', ');
    parts.push(`**Người:** ${userMentions}`);
  }

  if (roleIds.length > 0) {
    const roleMentions = roleIds.map(id => `<@&${id}>`).join(', ');
    parts.push(`**Vai trò:** ${roleMentions}`);
  }

  if (parts.length === 0) {
    return '*Chưa có ai được tin cậy*';
  }

  return parts.join('\n');
}
