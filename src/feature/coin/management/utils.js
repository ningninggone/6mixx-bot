/**
 * Admin Coin Utilities - Helper functions for add and remove coin operations
 */

import { ADD_CONFIG, REMOVE_CONFIG } from './config.js';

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

/**
 * Validate add amount
 * @param {number} amount - Amount to validate
 * @returns {Object} Validation result with success and error message
 */
export function validateAddAmount(amount) {
  if (typeof amount !== 'number' || isNaN(amount)) {
    return { success: false, error: 'Số lượng coin phải là số hợp lệ' };
  }

  if (amount < ADD_CONFIG.MIN_ADD_AMOUNT) {
    return {
      success: false,
      error: `Số lượng coin tối thiểu là ${ADD_CONFIG.MIN_ADD_AMOUNT.toLocaleString()}`
    };
  }

  if (amount > ADD_CONFIG.MAX_ADD_AMOUNT) {
    return {
      success: false,
      error: `Số lượng coin tối đa là ${ADD_CONFIG.MAX_ADD_AMOUNT.toLocaleString()}`
    };
  }

  return { success: true };
}

/**
 * Generate add transaction ID
 * @param {string} adminId - Admin user ID
 * @param {string} targetId - Target user ID
 * @param {number} amount - Amount being added
 * @returns {string} Unique transaction ID
 */
export function generateAddTransactionId(adminId, targetId, amount) {
  return `add_${Date.now()}_${adminId}_${targetId}_${amount}`;
}

/**
 * Validate remove amount
 * @param {number} amount - Amount to validate
 * @returns {Object} Validation result with success and error message
 */
export function validateRemoveAmount(amount) {
  if (typeof amount !== 'number' || isNaN(amount)) {
    return { success: false, error: 'Số lượng coin phải là số hợp lệ' };
  }

  if (amount < REMOVE_CONFIG.MIN_REMOVE_AMOUNT) {
    return {
      success: false,
      error: `Số lượng coin tối thiểu là ${REMOVE_CONFIG.MIN_REMOVE_AMOUNT.toLocaleString()}`
    };
  }

  if (amount > REMOVE_CONFIG.MAX_REMOVE_AMOUNT) {
    return {
      success: false,
      error: `Số lượng coin tối đa là ${REMOVE_CONFIG.MAX_REMOVE_AMOUNT.toLocaleString()}`
    };
  }

  return { success: true };
}

/**
 * Generate remove transaction ID
 * @param {string} adminId - Admin user ID
 * @param {string} targetId - Target user ID
 * @param {number} amount - Amount being removed
 * @returns {string} Unique transaction ID
 */
export function generateRemoveTransactionId(adminId, targetId, amount) {
  return `remove_${Date.now()}_${adminId}_${targetId}_${amount}`;
}
