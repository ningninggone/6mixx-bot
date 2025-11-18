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
import {
  randomThreeFaces,
  countFaceOccurrences,
  calculateWinnings,
  formatResultFaces
} from '../utils/helpers.js';
import { getFaceName } from '../utils/constants.js';
import { COIN_CONFIG } from '../../../coin/utils/config.js';

class BaucuaService {
  /**
   * Play a game of Baucua
   * @param {string} userId - User ID
   * @param {string} selectedFace - Selected face (normalized lowercase)
   * @param {number} betAmount - Bet amount
   * @returns {Promise<{success: boolean, data?: Object, error?: string}>}
   */
  async playGame(userId, selectedFace, betAmount) {
    try {
      // Check if user is already playing (lock check)
      if (cacheRepository.isLocked(userId)) {
        return { success: false, error: 'ALREADY_PLAYING' };
      }

      // Execute game logic with lock
      return await cacheRepository.withLock(userId, async () => {
        // Get user balance
        const currentBalance = await userRepository.getUserBalance(userId);

        // Validate balance again (in case it changed)
        const balanceValidation = validationService.validateBalance(currentBalance, betAmount);
        if (!balanceValidation.success) {
          return balanceValidation;
        }

        // Random 3 faces
        const resultFaces = randomThreeFaces();

        // Count occurrences
        const count = countFaceOccurrences(selectedFace, resultFaces);

        // Calculate winnings (can be negative if lost)
        const coinChange = calculateWinnings(count, betAmount);

        // Update user coins
        let newBalance;
        if (coinChange > 0) {
          // Win: add coins
          const addResult = await userRepository.addCoins(userId, coinChange);
          if (!addResult.success) {
            return { success: false, error: 'DATABASE_ERROR' };
          }
          newBalance = addResult.newBalance;
        } else {
          // Lose: remove coins
          const removeResult = await userRepository.removeCoins(userId, Math.abs(coinChange));
          if (!removeResult.success) {
            return { success: false, error: 'DATABASE_ERROR' };
          }
          newBalance = removeResult.newBalance;
        }

        // Format result description
        const resultDescription = this.#formatTransactionDescription(
          selectedFace,
          resultFaces,
          count,
          coinChange
        );

        // Log transaction
        // For wins: use toUserId with positive amount
        // For losses: use fromUserId with bet amount
        if (coinChange > 0) {
          await transactionService.logTransaction({
            toUserId: userId,
            amount: coinChange,
            type: 'baucua',
            description: resultDescription,
            channelId: null,
            messageId: null
          });
        } else {
          await transactionService.logTransaction({
            fromUserId: userId,
            amount: betAmount,
            type: 'baucua',
            description: resultDescription,
            channelId: null,
            messageId: null
          });
        }

        // Format result faces for display
        const formattedResultFaces = formatResultFaces(resultFaces);

        return {
          success: true,
          data: {
            selectedFace,
            betAmount,
            resultFaces: formattedResultFaces,
            count,
            coinChange,
            newBalance,
            isWin: count > 0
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
   * @param {string} selectedFace - Selected face
   * @param {string[]} resultFaces - Result faces array
   * @param {number} count - Occurrence count
   * @param {number} coinChange - Coin change amount
   * @returns {string}
   */
  #formatTransactionDescription(selectedFace, resultFaces, count, coinChange) {
    const faceName = getFaceName(selectedFace);
    const resultStr = resultFaces.map(f => getFaceName(f)).join(', ');
    const status = count > 0 ? 'Thắng' : 'Thua';
    const changeStr = coinChange >= 0 ? `+${coinChange}` : `${coinChange}`;

    return `Bầu Cua: Cược ${faceName} | Kết quả: ${resultStr} (${count} lần) | ${status} ${changeStr} ${COIN_CONFIG.EMOJI_MIXX_COIN}`;
  }
}

export const baucuaService = new BaucuaService();
