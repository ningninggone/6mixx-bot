/**
 * Transfer Utilities - Helper functions for transfer operations
 */

import { getCurrentDateInTimezone } from './config.js';

/**
 * Get current date in configured timezone
 * @returns {string} Date string in YYYY-MM-DD format
 */
export function getVietnamDate() {
  return getCurrentDateInTimezone();
}

/**
 * Format coin amount with emoji
 * @param {number} amount - Coin amount
 * @param {string} emoji - Coin emoji (optional, defaults to config)
 * @returns {string} Formatted string
 */
export function formatCoinAmount(amount, emoji) {
  const defaultEmoji = emoji || '💰'; // Will be updated to use config later
  return `${amount.toLocaleString()} ${defaultEmoji}`;
}

/**
 * Calculate percentage string
 * @param {number} value - Current value
 * @param {number} total - Total value
 * @returns {string} Percentage string with 1 decimal place
 */
export function formatPercentage(value, total) {
  if (total === 0) return '0.0%';
  return ((value / total) * 100).toFixed(1) + '%';
}
