/**
 * Service xử lý logic game Bầu Cua
 */
import { userRepository } from '../../../coin/repositories/index.js';
import { transactionService } from '../../../coin/services/index.js';
import { cacheRepository } from '../repositories/index.js';
import { validationService } from './ValidationService.js';
import { randomThreeFaces, countFaceOccurrences, calculateWinnings } from '../utils/helpers.js';
import { getFaceName } from '../utils/constants.js';
import { logger } from '../../../../utils/logger.js';
import { COIN_CONFIG } from '../../../coin/utils/config.js';
import { BAUCUA_CONFIG } from '../utils/config.js';

class BaucuaService {
  /**
   * Chơi game Bầu Cua với nhiều cược
   *
   * Flow:
   * 1. Kiểm tra lock để tránh spam đồng thời
   * 2. Validate số dư
   * 3. Random kết quả 3 mặt
   * 4. Tính toán thắng/thua cho từng cược
   * 5. Cập nhật coin atomic (1 query thay vì nhiều query)
   * 6. Log transaction (non-blocking)
   */
  async playGame(userId, bets) {
    try {
      // Kiểm tra lock trước để tránh race condition
      // Nếu đã lock thì reject ngay, không cần vào withLock
      if (cacheRepository.isLocked(userId)) {
        return { success: false, error: 'ALREADY_PLAYING' };
      }

      // Thực thi game logic trong lock để đảm bảo atomicity
      return await cacheRepository.withLock(userId, async () => {
        // Tính tổng số tiền cược
        const totalBetAmount = bets.reduce((sum, bet) => sum + bet.amount, 0);

        // Lấy số dư hiện tại (trong lock để tránh thay đổi giữa chừng)
        const currentBalance = await userRepository.getUserBalance(userId);

        // Validate lại số dư (có thể đã thay đổi từ lúc parse)
        const balanceValidation = validationService.validateBalance(currentBalance, totalBetAmount);
        if (!balanceValidation.success) {
          return balanceValidation;
        }

        // Random 3 mặt từ 6 mặt có sẵn
        const resultFaces = randomThreeFaces();

        // Tính toán kết quả cho từng cược
        const betResults = bets.map(bet => {
          const count = countFaceOccurrences(bet.face, resultFaces);
          const winnings = calculateWinnings(count, bet.amount);

          // coinChange: thay đổi coin cho cược này
          // - Thua (count = 0): mất số tiền cược (-bet.amount)
          // - Thắng (count > 0): nhận tiền thắng (winnings = count * betAmount)
          // Lưu ý: tiền cược đã được trừ trước, nên khi thắng chỉ cộng winnings
          const coinChange = count === 0 ? -bet.amount : winnings;

          return {
            face: bet.face,
            amount: bet.amount,
            count, // Số lần mặt xuất hiện (0-3)
            winnings, // Tổng tiền thắng (0 nếu thua, count * betAmount nếu thắng)
            coinChange, // Thay đổi coin cho cược này
            isWin: count > 0
          };
        });

        // Tính tổng tiền thắng và tổng tiền cược của các cược thắng
        const totalWinnings = betResults.reduce((sum, result) => sum + result.winnings, 0);
        const winningBetsAmount = betResults
          .filter(result => result.isWin)
          .reduce((sum, result) => sum + result.amount, 0);

        // Tính tổng thay đổi coin:
        // = (tiền thắng + tiền cược của các cược thắng) - tổng tiền cược
        // Ví dụ: cược 30k (3 cược 10k), thắng 1 cược 20k → change = (20k + 10k) - 30k = 0k
        const totalCoinChange = totalWinnings + winningBetsAmount - totalBetAmount;

        // Cập nhật coin atomic (1 query thay vì remove + add)
        // requiredBalance: chỉ check khi trừ coin (totalCoinChange < 0)
        const updateResult = await userRepository.updateCoinsAtomic(
          userId,
          totalCoinChange,
          totalCoinChange < 0 ? totalBetAmount : 0
        );

        // Xử lý lỗi từ database
        if (!updateResult.success) {
          if (updateResult.error === 'INSUFFICIENT_BALANCE') {
            // Số dư không đủ (có thể đã thay đổi sau khi validate)
            return { success: false, error: 'INSUFFICIENT_BALANCE', currentBalance };
          }
          // Lỗi database khác
          return { success: false, error: 'DATABASE_ERROR' };
        }

        const newBalance = updateResult.newBalance;

        // Format mô tả giao dịch để log
        const resultDescription = this.#formatTransactionDescription(
          bets,
          resultFaces,
          betResults,
          totalCoinChange
        );

        // Log transaction chỉ khi có thay đổi coin (không log khi totalCoinChange = 0)
        // Sử dụng fire-and-forget để không block response
        if (totalCoinChange !== 0) {
          const logPromise =
            totalCoinChange > 0
              ? transactionService.logTransaction({
                  // Thắng: log như nhận coin
                  toUserId: userId,
                  amount: totalCoinChange,
                  type: 'baucua',
                  description: resultDescription,
                  channelId: null,
                  messageId: null
                })
              : transactionService.logTransaction({
                  // Thua: log như mất coin
                  fromUserId: userId,
                  amount: Math.abs(totalCoinChange), // Dùng giá trị tuyệt đối
                  type: 'baucua',
                  description: resultDescription,
                  channelId: null,
                  messageId: null
                });

          // Catch error nhưng không throw để không ảnh hưởng đến game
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
            resultFaces,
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
   * Định dạng mô tả giao dịch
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
