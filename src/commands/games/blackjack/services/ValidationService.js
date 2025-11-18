/**
 * ValidationService - Input validation logic
 * Singleton pattern
 */
class ValidationService {
  /**
   * Validate bet amount
   * @param {number} amount - Bet amount
   * @param {number} minBet - Minimum bet
   * @param {number} balance - User balance
   * @returns {{success: boolean, error?: string}}
   */
  validateBetAmount(amount, minBet, balance) {
    if (!amount || isNaN(amount) || amount <= 0) {
      return { success: false, error: 'INVALID_BET_AMOUNT' };
    }

    if (amount < minBet) {
      return { success: false, error: 'BET_TOO_SMALL', minBet };
    }

    if (amount > balance) {
      return { success: false, error: 'INSUFFICIENT_BALANCE', balance, betAmount: amount };
    }

    return { success: true };
  }

  /**
   * Validate game exists
   * @param {Object|null} game - Game state
   * @returns {{success: boolean, error?: string}}
   */
  validateGameExists(game) {
    if (!game) {
      return { success: false, error: 'GAME_NOT_FOUND' };
    }

    return { success: true };
  }

  /**
   * Validate game state
   * @param {Object} game - Game state
   * @param {string|Array<string>} expectedStates - Expected state(s)
   * @returns {{success: boolean, error?: string}}
   */
  validateGameState(game, expectedStates) {
    if (!game) {
      return { success: false, error: 'GAME_NOT_FOUND' };
    }

    const states = Array.isArray(expectedStates) ? expectedStates : [expectedStates];
    if (!states.includes(game.state)) {
      return { success: false, error: 'INVALID_GAME_STATE' };
    }

    return { success: true };
  }

  /**
   * Validate user can double down
   * @param {number} currentBalance - Current user balance
   * @param {number} betAmount - Current bet amount
   * @returns {{success: boolean, error?: string}}
   */
  validateDoubleDown(currentBalance, betAmount) {
    if (currentBalance < betAmount) {
      return {
        success: false,
        error: 'CANNOT_DOUBLE',
        currentBalance,
        betAmount
      };
    }

    return { success: true };
  }
}

export const validationService = new ValidationService();

