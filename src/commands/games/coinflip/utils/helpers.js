/**
 * Các hàm helper cho game Coinflip
 */
import { VALID_FACES, FACES } from './constants.js';

/**
 * Random một mặt (mặt ngửa hoặc mặt sấp)
 */
export function randomFlip() {
  const randomIndex = Math.floor(Math.random() * VALID_FACES.length);
  return VALID_FACES[randomIndex];
}

/**
 * Parse số tiền cược từ argument ("all" hoặc số)
 */
export function parseBetAmount(betArg, userBalance) {
  if (!betArg) {
    return { success: false, error: 'MISSING_BET' };
  }

  const normalized = betArg.toLowerCase().trim();

  if (normalized === 'all') {
    if (userBalance <= 0) {
      return { success: false, error: 'INSUFFICIENT_BALANCE' };
    }
    return { success: true, amount: userBalance };
  }

  const amount = parseInt(normalized, 10);
  if (isNaN(amount) || amount <= 0) {
    return { success: false, error: 'INVALID_AMOUNT' };
  }

  if (amount > userBalance) {
    return { success: false, error: 'INSUFFICIENT_BALANCE' };
  }

  return { success: true, amount };
}

/**
 * Format số coin với emoji
 */
export function formatCoinAmount(amount, emoji) {
  const sign = amount >= 0 ? '+' : '';
  return `${sign}${amount.toLocaleString('vi-VN')} ${emoji}`;
}

/**
 * Format kết quả flip để hiển thị
 * @param {string} face - Mặt kết quả
 * @param {boolean} showPlaceholder - Có hiển thị placeholder không (đang flip)
 * @returns {string}
 */
export function formatFlipResult(face, showPlaceholder = false) {
  if (showPlaceholder) {
    return '🪙 Đang tung đồng xu...';
  }

  if (!face) {
    return '🪙';
  }

  const faceData = FACES[face];
  return `${faceData.emoji} **${faceData.name}**`;
}
