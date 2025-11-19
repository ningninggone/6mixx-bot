/**
 * Các hàm helper cho game Bầu Cua
 */
import { VALID_FACES, getFaceEmoji, getFaceName, FACES } from './constants.js';

/**
 * Random 3 mặt từ 6 emoji
 */
export function randomThreeFaces() {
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
 */
export function countFaceOccurrences(selectedFace, resultFaces) {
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
 *
 * Công thức: count * betAmount
 * - count = 0: thua, trả về 0
 * - count = 1: thắng 1 lần, nhận 1x betAmount
 * - count = 2: thắng 2 lần, nhận 2x betAmount
 * - count = 3: thắng 3 lần, nhận 3x betAmount
 *
 * Lưu ý: Tiền cược đã được trừ trước đó, nên đây chỉ là tiền thắng thêm
 */
export function calculateWinnings(count, betAmount) {
  if (count === 0) {
    return 0;
  }
  return count * betAmount;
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
 * Parse nhiều mặt cược từ arguments
 * Format: face1 amount1 face2 amount2 ...
 *
 * Validation rules:
 * - Args phải là số chẵn (mỗi cược cần face + amount)
 * - Không được trùng mặt cược
 * - Nếu dùng "all", chỉ được cược 1 mặt
 * - Mỗi cược phải >= minBet
 * - Tổng cược không được vượt quá số dư
 */
export function parseMultipleBets(args, userBalance, minBet) {
  const ARGS_PER_BET = 2; // face + amount

  // Kiểm tra format: phải có ít nhất ARGS_PER_BET args và là số chẵn
  if (args.length < ARGS_PER_BET || args.length % ARGS_PER_BET !== 0) {
    return { success: false, error: 'INVALID_FORMAT' };
  }

  // Kiểm tra nếu dùng "all" thì chỉ được cược 1 mặt
  // (vì "all" có nghĩa là cược tất cả số dư)
  const hasAll = args.some(
    (arg, index) => index % ARGS_PER_BET === 1 && arg.toLowerCase().trim() === 'all'
  );
  if (hasAll && args.length > ARGS_PER_BET) {
    return { success: false, error: 'ALL_SINGLE_FACE_ONLY' };
  }

  const bets = [];
  const seenFaces = new Set(); // Dùng Set để check duplicate nhanh
  let totalAmount = 0;

  // Parse từng cặp (face, amount)
  for (let i = 0; i < args.length; i += ARGS_PER_BET) {
    const faceArg = args[i]?.toLowerCase().trim();
    const betArg = args[i + 1]?.trim();

    // Kiểm tra args có tồn tại không
    if (!faceArg || !betArg) {
      return { success: false, error: 'MISSING_ARGUMENTS' };
    }

    // Validate mặt cược
    const normalizedFace = faceArg.toLowerCase();
    if (!VALID_FACES.includes(normalizedFace)) {
      return { success: false, error: 'INVALID_FACE', invalidFace: faceArg };
    }

    // Kiểm tra duplicate mặt cược
    if (seenFaces.has(normalizedFace)) {
      return { success: false, error: 'DUPLICATE_FACE', duplicateFace: normalizedFace };
    }
    seenFaces.add(normalizedFace);

    // Parse số tiền cược
    const parseResult = parseBetAmount(betArg, userBalance);
    if (!parseResult.success) {
      return { success: false, error: parseResult.error, face: normalizedFace };
    }

    const amount = parseResult.amount;

    // Kiểm tra số tiền cược tối thiểu
    if (amount < minBet) {
      return { success: false, error: 'BET_TOO_SMALL', face: normalizedFace, minBet };
    }

    totalAmount += amount;

    bets.push({
      face: normalizedFace,
      amount
    });
  }

  // Kiểm tra tổng số tiền cược không vượt quá số dư
  // (cần check lại vì có thể parse "all" nhiều lần)
  if (totalAmount > userBalance) {
    return { success: false, error: 'INSUFFICIENT_BALANCE', totalAmount, userBalance };
  }

  return { success: true, bets, totalAmount };
}

/**
 * Format kết quả 3 mặt thành chuỗi hiển thị
 */
export function formatResultFaces(faces) {
  return faces.map(face => `${getFaceEmoji(face)} ${getFaceName(face)}`).join(' | ');
}

/**
 * Format partial result với placeholder cho rolling effect
 */
export function formatPartialResultFaces(faces, showPlaceholder = false) {
  const formatted = faces.map(face => `${getFaceEmoji(face)} ${getFaceName(face)}`).join(' | ');
  if (showPlaceholder && faces.length < 3) {
    return formatted + ' | ⏳ 🎲';
  }
  return formatted;
}

/**
 * Format số coin với emoji
 */
export function formatCoinAmount(amount, emoji) {
  const sign = amount >= 0 ? '+' : '';
  return `${sign}${amount.toLocaleString('vi-VN')} ${emoji}`;
}

/**
 * Format bàn chơi chỉ hiển thị các mặt đã đặt cược
 * @param {Array} bets - Danh sách các cược đã đặt
 * @param {string} coinEmoji - Emoji coin
 * @returns {string}
 */
export function formatGameBoard(bets = [], coinEmoji) {
  if (!bets || bets.length === 0) {
    return 'Chưa có cược nào';
  }

  // Chỉ hiển thị các mặt đã đặt cược, format gọn gàng
  return bets
    .map(bet => {
      const faceData = FACES[bet.face];
      return `${faceData.emoji} **${faceData.name}** - ${bet.amount.toLocaleString('vi-VN')} ${coinEmoji}`;
    })
    .join('\n');
}

/**
 * Format kết quả quay
 * @param {Array} faces - Mảng 3 mặt kết quả
 * @param {boolean} showPlaceholder - Có hiển thị placeholder không
 * @returns {string}
 */
export function formatRollingResult(faces, showPlaceholder = false) {
  if (faces.length === 0) {
    return '🎲';
  }

  const formatted = faces
    .map(face => {
      const faceData = FACES[face];
      return `${faceData.emoji} **${faceData.name}**`;
    })
    .join(' • ');

  if (showPlaceholder && faces.length < 3) {
    return formatted + ' • 🎲';
  }

  return formatted;
}

/**
 * Format kết quả từng mặt cược
 * @param {Array} betResults - Kết quả từng mặt cược
 * @param {string} coinEmoji - Emoji coin
 * @returns {string}
 */
export function formatBetResults(betResults, coinEmoji) {
  return betResults
    .map(result => {
      const faceData = FACES[result.face];
      if (result.isWin) {
        return `${faceData.emoji} **${faceData.name}** x${result.count} → +${result.winnings.toLocaleString('vi-VN')} ${coinEmoji}`;
      } else {
        return `${faceData.emoji} **${faceData.name}** → -${result.amount.toLocaleString('vi-VN')} ${coinEmoji}`;
      }
    })
    .join('\n');
}
