/**
 * BaucuaService - Core game logic and coin operations
 * Singleton pattern
 *
 * Responsibilities:
 * - Game logic orchestration
 * - Coin operations
 * - Transaction logging
 */
import { userRepository } from '../../../coin/repositories/index.js';
import { transactionService } from '../../../coin/services/index.js';
import { cacheRepository } from '../repositories/index.js';
import { validationService } from './ValidationService.js';
import { randomThreeFaces, countFaceOccurrences, calculateWinnings } from '../utils/helpers.js';
import { getFaceName } from '../utils/constants.js';
import { COIN_CONFIG } from '../../../coin/utils/config.js';

class BaucuaService {
  /**
   * Play a game of Baucua with multiple bets
   * @param {string} userId - User ID
   * @param {Array<{face: string, amount: number}>} bets - Array of bets [{face, amount}, ...]
   * @returns {Promise<{success: boolean, data?: Object, error?: string}>}
   */
  async playGame(userId, bets) {
    try {
      // Check if user is already playing (lock check)
      if (cacheRepository.isLocked(userId)) {
        return { success: false, error: 'ALREADY_PLAYING' };
      }

      // Execute game logic with lock
      return await cacheRepository.withLock(userId, async () => {
        // Calculate total bet amount
        const totalBetAmount = bets.reduce((sum, bet) => sum + bet.amount, 0);

        // Get user balance
        const currentBalance = await userRepository.getUserBalance(userId);

        // Validate balance again (in case it changed)
        const balanceValidation = validationService.validateBalance(currentBalance, totalBetAmount);
        if (!balanceValidation.success) {
          return balanceValidation;
        }

        // Random 3 faces
        const resultFaces = randomThreeFaces();

        // Calculate winnings for each bet
        const betResults = bets.map(bet => {
          const count = countFaceOccurrences(bet.face, resultFaces);
          const coinChange = calculateWinnings(count, bet.amount);
          return {
            face: bet.face,
            amount: bet.amount,
            count,
            coinChange,
            isWin: count > 0
          };
        });

        // Calculate total coin change
        const totalCoinChange = betResults.reduce((sum, result) => sum + result.coinChange, 0);

        // Update user coins
        let newBalance;
        if (totalCoinChange > 0) {
          // Net win: add coins
          const addResult = await userRepository.addCoins(userId, totalCoinChange);
          if (!addResult.success) {
            return { success: false, error: 'DATABASE_ERROR' };
          }
          newBalance = addResult.newBalance;
        } else if (totalCoinChange < 0) {
          // Net loss: remove coins
          const removeResult = await userRepository.removeCoins(userId, Math.abs(totalCoinChange));
          if (!removeResult.success) {
            return { success: false, error: 'DATABASE_ERROR' };
          }
          newBalance = removeResult.newBalance;
        } else {
          // No change: get current balance without updating
          newBalance = await userRepository.getUserBalance(userId);
        }

        // Format result description
        const resultDescription = this.#formatTransactionDescription(
          bets,
          resultFaces,
          betResults,
          totalCoinChange
        );

        // Log transaction only if there's a coin change (not 0)
        if (totalCoinChange > 0) {
          await transactionService.logTransaction({
            toUserId: userId,
            amount: totalCoinChange,
            type: 'baucua',
            description: resultDescription,
            channelId: null,
            messageId: null
          });
        } else if (totalCoinChange < 0) {
          await transactionService.logTransaction({
            fromUserId: userId,
            amount: totalBetAmount,
            type: 'baucua',
            description: resultDescription,
            channelId: null,
            messageId: null
          });
        }
        // If totalCoinChange === 0, don't log transaction

        return {
          success: true,
          data: {
            bets,
            betResults,
            resultFaces: resultFaces, // Raw array for rolling effect
            totalBetAmount,
            totalCoinChange,
            newBalance,
            hasWin: betResults.some(r => r.isWin)
          }
        };
      });
    } catch (error) {
      console.error('[BaucuaService] Error playing game:', error);
      return { success: false, error: 'SYSTEM_ERROR' };
    }
  }

  /**
   * Format transaction description
   * @param {Array<{face: string, amount: number}>} bets - Array of bets
   * @param {string[]} resultFaces - Result faces array
   * @param {Array<{face: string, count: number, coinChange: number}>} betResults - Bet results
   * @param {number} totalCoinChange - Total coin change
   * @returns {string}
   */
  #formatTransactionDescription(bets, resultFaces, betResults, totalCoinChange) {
    const betStr = bets.map(b => `${getFaceName(b.face)} (${b.amount})`).join(', ');
    const resultStr = resultFaces.map(f => getFaceName(f)).join(', ');
    const status = totalCoinChange > 0 ? 'Thắng' : 'Thua';
    const changeStr = totalCoinChange >= 0 ? `+${totalCoinChange}` : `${totalCoinChange}`;

    return `Bầu Cua: Cược ${betStr} | Kết quả: ${resultStr} | ${status} ${changeStr} ${COIN_CONFIG.EMOJI_MIXX_COIN}`;
  }
}

export const baucuaService = new BaucuaService();
