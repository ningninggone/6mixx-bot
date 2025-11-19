/**
 * Service xử lý validation cho Bầu Cua
 */
import { isValidFace } from '../utils/constants.js';
import { BAUCUA_CONFIG } from '../utils/config.js';
import { parseBetAmount } from '../utils/helpers.js';

class ValidationService {
  /**
   * Kiểm tra tên mặt có hợp lệ không
   */
  validateFace(face) {
    if (!face) {
      return { success: false, error: 'INVALID_FACE' };
    }

    const normalized = face.toLowerCase().trim();
    if (!isValidFace(normalized)) {
      return { success: false, error: 'INVALID_FACE' };
    }

    return { success: true, normalizedFace: normalized };
  }

  /**
   * Kiểm tra số tiền cược
   */
  validateBetAmount(betArg, userBalance) {
    const parseResult = parseBetAmount(betArg, userBalance);
    if (!parseResult.success) {
      return parseResult;
    }

    const amount = parseResult.amount;

    if (amount < BAUCUA_CONFIG.MIN_BET) {
      return {
        success: false,
        error: 'BET_TOO_SMALL',
        minBet: BAUCUA_CONFIG.MIN_BET
      };
    }

    return { success: true, amount };
  }

  /**
   * Kiểm tra số dư có đủ không
   */
  validateBalance(currentBalance, amount) {
    if (currentBalance < amount) {
      return {
        success: false,
        error: 'INSUFFICIENT_BALANCE',
        currentBalance
      };
    }

    return { success: true };
  }
}

export const validationService = new ValidationService();
