/**
 * Transfer Utilities - Helper functions for transfer operations
 */

import { TRANSFER_CONFIG } from './config.js';
import { MIXXCOIN_EMOJI } from '../../../shared/constants/emojis.js';

/**
 * Calculate timezone offset in milliseconds
 * @returns {number} Offset in milliseconds
 */
export function getTimezoneOffsetMs() {
  return TRANSFER_CONFIG.TIMEZONE_OFFSET * 60 * 60 * 1000;
}

/**
 * Get current date in configured timezone
 * @returns {string} Date string in YYYY-MM-DD format
 */
export function getCurrentDateInTimezone() {
  return new Date(Date.now() + getTimezoneOffsetMs()).toISOString().split('T')[0];
}

/**
 * Get current date in Vietnam timezone (alias for getCurrentDateInTimezone)
 * @returns {string} Date string in YYYY-MM-DD format
 */
export function getVietnamDate() {
  return getCurrentDateInTimezone();
}

/**
 * Check if it's time for daily reset
 * @returns {boolean} True if it's time for daily reset
 */
export function isDailyResetTime() {
  const now = new Date(Date.now() + getTimezoneOffsetMs());
  return now.getHours() === TRANSFER_CONFIG.DAILY_RESET_HOUR && now.getMinutes() === 0;
}

/**
 * Format coin amount with emoji
 * @param {number} amount - Coin amount
 * @param {string} emoji - Coin emoji (optional, defaults to config)
 * @returns {string} Formatted string
 */
export function formatCoinAmount(amount, emoji) {
  const defaultEmoji = emoji || MIXXCOIN_EMOJI;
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
