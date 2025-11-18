/**
 * ValidationService - Input validation logic for Baucua
 * Singleton pattern
 */
import { isValidFace } from '../utils/constants.js';
import { BAUCUA_CONFIG } from '../utils/config.js';
import { parseBetAmount } from '../utils/helpers.js';

class ValidationService {
  /**
   * Validate face name
   * @param {string} face - Face name (case-insensitive)
   * @returns {{success: boolean, error?: string, normalizedFace?: string}}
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
   * Validate bet amount
   * @param {string} betArg - Bet argument ("all" or number)
   * @param {number} userBalance - User's current balance
   * @returns {{success: boolean, amount?: number, error?: string}}
   */
  validateBetAmount(betArg, userBalance) {
    const parseResult = parseBetAmount(betArg, userBalance);
    if (!parseResult.success) {
      return parseResult;
    }

    const amount = parseResult.amount;

    // Check min bet limit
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
   * Validate user has sufficient balance
   * @param {number} currentBalance - User's current balance
   * @param {number} amount - Amount needed
   * @returns {{success: boolean, error?: string, currentBalance?: number}}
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
