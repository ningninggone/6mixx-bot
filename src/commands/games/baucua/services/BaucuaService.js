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
import { logger } from '../../../../utils/logger.js';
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

        // Get user balance once (cached during lock)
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
          const winnings = calculateWinnings(count, bet.amount); // 0 if lose, count * betAmount if win
          // coinChange calculation:
          // - If lose: coinChange = -betAmount (lost the bet)
          // - If win: coinChange = winnings (received winnings, betAmount already deducted)
          const coinChange = count === 0 ? -bet.amount : winnings;
          return {
            face: bet.face,
            amount: bet.amount,
            count,
            winnings, // Total winnings (0 if lose, count * betAmount if win)
            coinChange, // Net change for this bet (-betAmount if lose, winnings if win)
            isWin: count > 0
          };
        });

        // Calculate total winnings and net change
        const totalWinnings = betResults.reduce((sum, result) => sum + result.winnings, 0);
        const winningBetsAmount = betResults
          .filter(result => result.isWin)
          .reduce((sum, result) => sum + result.amount, 0);

        // Calculate net coin change:
        // Original logic: remove totalBetAmount, then add back (winnings + winning bets amount)
        // Net change = -totalBetAmount + (winnings + winning bets amount)
        // = winnings + winning bets amount - totalBetAmount
        //
        // Alternative calculation using coinChange per bet:
        // coinChange for losing bet = -betAmount
        // coinChange for winning bet = winnings (count * betAmount)
        // totalCoinChange = sum(coinChange) = totalWinnings - (totalBetAmount - winningBetsAmount)
        // = totalWinnings - totalBetAmount + winningBetsAmount
        // = totalWinnings + winningBetsAmount - totalBetAmount
        const totalCoinChange = totalWinnings + winningBetsAmount - totalBetAmount;

        // Perform single atomic update instead of remove + add
        // If totalCoinChange is negative, we're deducting; if positive, we're adding
        // When deducting, ensure user has enough balance (totalBetAmount)
        const updateResult = await userRepository.updateCoinsAtomic(
          userId,
          totalCoinChange,
          totalCoinChange < 0 ? totalBetAmount : 0 // Only check balance when deducting
        );

        if (!updateResult.success) {
          if (updateResult.error === 'INSUFFICIENT_BALANCE') {
            return { success: false, error: 'INSUFFICIENT_BALANCE', currentBalance };
          }
          return { success: false, error: 'DATABASE_ERROR' };
        }

        const newBalance = updateResult.newBalance;

        // Format result description
        const resultDescription = this.#formatTransactionDescription(
          bets,
          resultFaces,
          betResults,
          totalCoinChange
        );

        // Log transaction only if there's a coin change (not 0)
        // Use non-blocking fire-and-forget for better performance
        if (totalCoinChange !== 0) {
          const logPromise =
            totalCoinChange > 0
              ? transactionService.logTransaction({
                  toUserId: userId,
                  amount: totalCoinChange,
                  type: 'baucua',
                  description: resultDescription,
                  channelId: null,
                  messageId: null
                })
              : transactionService.logTransaction({
                  fromUserId: userId,
                  amount: Math.abs(totalCoinChange), // Use actual loss amount, not totalBetAmount
                  type: 'baucua',
                  description: resultDescription,
                  channelId: null,
                  messageId: null
                });

          // Fire and forget - don't block game response
          logPromise.catch(error => {
            logger.error('[BaucuaService] Error logging transaction', error, {
              module: 'BaucuaService',
              function: 'playGame',
              userId
            });
          });
        }

        logger.info(
          `Baucua game: ${userId} cược ${totalBetAmount} coin, kết quả: ${resultFaces.join(', ')}, coinChange: ${totalCoinChange}`,
          {
            module: 'BaucuaService',
            function: 'playGame',
            userId,
            totalBetAmount,
            totalCoinChange,
            resultFaces: resultFaces.join(', '),
            hasWin: betResults.some(r => r.isWin)
          }
        );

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
      logger.error('[BaucuaService] Error playing game', error, {
        module: 'BaucuaService',
        function: 'playGame',
        userId
      });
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
