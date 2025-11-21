/**
 * VIP System Utilities
 * Helper functions for VIP system operations
 */

import { VIP_LEVELS } from '../../../database/data/vip.js';

/**
 * Get VIP level data by user VIP level
 * @param {number} userVipLevel - User's current VIP level
 * @returns {Object|null} VIP level data or null if not found
 */
export function getVipLevelByUserLevel(userVipLevel) {
  return VIP_LEVELS.find(vip => vip.level === userVipLevel) || null;
}

/**
 * Get next VIP level data
 * @param {number} currentLevel - Current VIP level
 * @returns {Object|null} Next VIP level data or null if max level
 */
export function getNextVipLevel(currentLevel) {
  return VIP_LEVELS.find(vip => vip.level === currentLevel + 1) || null;
}

/**
 * Check if user can upgrade to next VIP level
 * @param {number} currentLevel - Current VIP level
 * @returns {boolean} True if can upgrade, false if max level
 */
export function canUpgradeVip(currentLevel) {
  return currentLevel < 30;
}

/**
 * Get VIP levels available for upgrade from current level
 * @param {number} currentLevel - Current VIP level
 * @returns {Array} Array of VIP levels available for upgrade
 */
export function getAvailableVipUpgrades(currentLevel) {
  return VIP_LEVELS.filter(vip => vip.level > currentLevel);
}

/**
 * Calculate transfer fee for an amount
 * @param {number} amount - Transfer amount
 * @param {number} vipLevel - User's VIP level
 * @returns {number} Transfer fee amount
 */
export function calculateTransferFee(amount, vipLevel) {
  const vipData = getVipLevelByUserLevel(vipLevel);
  if (!vipData) return 0;

  return Math.round(amount * vipData.transferFee);
}

/**
 * Check if transfer amount is within daily limit
 * @param {number} amount - Transfer amount
 * @param {number} currentDailyTransferred - Amount already transferred today
 * @param {number} vipLevel - User's VIP level
 * @returns {Object} { valid: boolean, remainingLimit: number }
 */
export function checkDailyTransferLimit(amount, currentDailyTransferred, vipLevel) {
  const vipData = getVipLevelByUserLevel(vipLevel);
  if (!vipData) return { valid: false, remainingLimit: 0 };

  const remainingLimit = vipData.dailyTransferLimit - currentDailyTransferred;
  const valid = (currentDailyTransferred + amount) <= vipData.dailyTransferLimit;

  return { valid, remainingLimit };
}

/**
 * Get daily reward for VIP level
 * @param {number} vipLevel - User's VIP level
 * @returns {number} Daily reward amount
 */
export function getVipDailyReward(vipLevel) {
  const vipData = getVipLevelByUserLevel(vipLevel);
  return vipData?.dailyReward || 1000;
}

/**
 * Get VIP multiplier
 * @param {number} vipLevel - User's VIP level
 * @returns {number} Multiplier value
 */
export function getVipMultiplier(vipLevel) {
  const vipData = getVipLevelByUserLevel(vipLevel);
  return vipData?.multiplier || 1.0;
}
