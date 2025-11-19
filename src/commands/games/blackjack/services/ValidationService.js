/**
 * Service xử lý validation cho Blackjack
 */
class ValidationService {
  /**
   * Kiểm tra số tiền cược
   */
  validateBetAmount(amount, minBet, balance) {
    if (!amount || isNaN(amount) || amount <= 0) {
      return { success: false, error: 'INVALID_BET_AMOUNT' };
    }

    if (amount < minBet) {
      return { success: false, error: 'BET_TOO_SMALL', minBet };
    }

    // Check balance - phải đủ tiền để cược ban đầu
    if (amount > balance) {
      return { success: false, error: 'INSUFFICIENT_BALANCE', balance, betAmount: amount };
    }

    return { success: true };
  }

  /**
   * Kiểm tra game có tồn tại không
   */
  validateGameExists(game) {
    if (!game) {
      return { success: false, error: 'GAME_NOT_FOUND' };
    }

    return { success: true };
  }

  /**
   * Kiểm tra trạng thái game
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
   * Kiểm tra người chơi có thể nhân đôi cược không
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
