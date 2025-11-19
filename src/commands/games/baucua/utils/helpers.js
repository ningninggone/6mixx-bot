/**
 * Baucua Utility Helpers
 * Random faces, format results, parse bet amount
 */

import { VALID_FACES, getFaceEmoji, getFaceName } from './constants.js';

/**
 * Random 3 mặt từ 6 emoji
 * Optimized: reuse VALID_FACES array directly (it's small and immutable)
 * @returns {string[]} - Mảng 3 tên mặt (lowercase)
 */
export function randomThreeFaces() {
  // VALID_FACES is already an array, no need to copy for small array
  const faces = VALID_FACES;
  const result = new Array(3);

  for (let i = 0; i < 3; i++) {
    const randomIndex = Math.floor(Math.random() * faces.length);
    result[i] = faces[randomIndex];
  }

  return result;
}

/**
 * Đếm số lần một mặt xuất hiện trong kết quả
 * Optimized: assume inputs are already normalized (lowercase)
 * @param {string} selectedFace - Mặt đã chọn (should be lowercase)
 * @param {string[]} resultFaces - Mảng 3 mặt kết quả (should be lowercase)
 * @returns {number} - Số lần xuất hiện (0-3)
 */
export function countFaceOccurrences(selectedFace, resultFaces) {
  // Optimized: direct comparison without toLowerCase if inputs are normalized
  // Fallback to lowercase for safety
  const normalized = selectedFace.toLowerCase();
  let count = 0;
  for (let i = 0; i < resultFaces.length; i++) {
    if (resultFaces[i].toLowerCase() === normalized) {
      count++;
    }
  }
  return count;
}

/**
 * Tính tiền thắng
 * @param {number} count - Số lần mặt xuất hiện (0-3)
 * @param {number} betAmount - Số tiền cược
 * @returns {number} - Số tiền thắng (0 nếu thua, count * betAmount nếu thắng)
 * Note: Tiền cược đã được trừ trước đó, nên khi thua trả về 0
 */
export function calculateWinnings(count, betAmount) {
  if (count === 0) {
    // Thua: không nhận gì (tiền cược đã bị trừ trước đó)
    return 0;
  }
  // Thắng: nhận count × betAmount
  // Ví dụ: cược 50.000, thắng 1 lần → nhận 50.000
  return count * betAmount;
}

/**
 * Parse số tiền cược từ argument
 * @param {string} betArg - Argument từ user ("all" hoặc số)
 * @param {number} userBalance - Số dư hiện tại của user
 * @returns {{success: boolean, amount?: number, error?: string}}
 */
export function parseBetAmount(betArg, userBalance) {
  if (!betArg) {
    return { success: false, error: 'MISSING_BET' };
  }

  const normalized = betArg.toLowerCase().trim();

  // Xử lý "all"
  if (normalized === 'all') {
    if (userBalance <= 0) {
      return { success: false, error: 'INSUFFICIENT_BALANCE' };
    }
    return { success: true, amount: userBalance };
  }

  // Parse số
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
 * Parse nhiều mặt cược từ arguments
 * Format: face1 amount1 face2 amount2 ...
 * @param {string[]} args - Arguments từ user
 * @param {number} userBalance - Số dư hiện tại của user
 * @param {number} minBet - Minimum bet amount
 * @returns {{success: boolean, bets?: Array<{face: string, amount: number}>, totalAmount?: number, error?: string}}
 */
export function parseMultipleBets(args, userBalance, minBet) {
  if (args.length < 2 || args.length % 2 !== 0) {
    return { success: false, error: 'INVALID_FORMAT' };
  }

  // Check if "all" is used - if so, only allow 1 bet
  const hasAll = args.some((arg, index) => index % 2 === 1 && arg.toLowerCase().trim() === 'all');
  if (hasAll && args.length > 2) {
    return { success: false, error: 'ALL_SINGLE_FACE_ONLY' };
  }

  const bets = [];
  const seenFaces = new Set();
  let totalAmount = 0;

  for (let i = 0; i < args.length; i += 2) {
    const faceArg = args[i]?.toLowerCase().trim();
    const betArg = args[i + 1]?.trim();

    if (!faceArg || !betArg) {
      return { success: false, error: 'MISSING_ARGUMENTS' };
    }

    // Validate face
    const normalizedFace = faceArg.toLowerCase();
    if (!VALID_FACES.includes(normalizedFace)) {
      return { success: false, error: 'INVALID_FACE', invalidFace: faceArg };
    }

    // Check duplicate face
    if (seenFaces.has(normalizedFace)) {
      return { success: false, error: 'DUPLICATE_FACE', duplicateFace: normalizedFace };
    }
    seenFaces.add(normalizedFace);

    // Parse bet amount
    const parseResult = parseBetAmount(betArg, userBalance);
    if (!parseResult.success) {
      return { success: false, error: parseResult.error, face: normalizedFace };
    }

    const amount = parseResult.amount;

    // Check min bet for this specific bet
    if (amount < minBet) {
      return { success: false, error: 'BET_TOO_SMALL', face: normalizedFace, minBet };
    }

    totalAmount += amount;

    bets.push({
      face: normalizedFace,
      amount
    });
  }

  // Check total balance - ensure total doesn't exceed user balance
  if (totalAmount > userBalance) {
    return { success: false, error: 'INSUFFICIENT_BALANCE', totalAmount, userBalance };
  }

  return { success: true, bets, totalAmount };
}

/**
 * Format kết quả 3 mặt thành chuỗi hiển thị
 * @param {string[]} faces - Mảng 3 tên mặt
 * @returns {string} - Chuỗi hiển thị với emoji
 */
export function formatResultFaces(faces) {
  return faces.map(face => `${getFaceEmoji(face)} ${getFaceName(face)}`).join(' | ');
}

/**
 * Format partial result với placeholder cho rolling effect
 * @param {string[]} faces - Mảng các mặt đã quay được
 * @param {boolean} showPlaceholder - Có hiển thị placeholder không
 * @returns {string} - Chuỗi hiển thị với emoji
 */
export function formatPartialResultFaces(faces, showPlaceholder = false) {
  const formatted = faces.map(face => `${getFaceEmoji(face)} ${getFaceName(face)}`).join(' | ');
  if (showPlaceholder && faces.length < 3) {
    return formatted + ' | ⏳ Đang quay...';
  }
  return formatted;
}

/**
 * Format số coin với emoji
 * @param {number} amount - Số coin
 * @param {string} emoji - Emoji coin
 * @returns {string}
 */
export function formatCoinAmount(amount, emoji) {
  const sign = amount >= 0 ? '+' : '';
  return `${sign}${amount.toLocaleString('vi-VN')} ${emoji}`;
}
