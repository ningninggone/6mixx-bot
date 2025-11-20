/**
 * Service xử lý logic game Coinflip
 */
import { userRepository } from '../../../coin/repositories/index.js';
import { transactionService } from '../../../coin/services/index.js';
import { cacheRepository } from '../repositories/index.js';
import { validationService } from './ValidationService.js';
import { randomFlip } from '../utils/helpers.js';
import { getFaceName } from '../utils/constants.js';
import { logger } from '../../../../utils/logger.js';
import { COIN_CONFIG } from '../../../coin/utils/config.js';

class CoinflipService {
  /**
   * Chơi game Coinflip
   *
   * Flow:
   * 1. Kiểm tra lock để tránh spam đồng thời
   * 2. Validate số dư
   * 3. Random kết quả flip (1 mặt)
   * 4. Tính toán thắng/thua: đúng mặt → nhận 2x tiền cược, sai → mất tiền cược
   * 5. Cập nhật coin atomic
   * 6. Log transaction (non-blocking)
   */
  async playGame(userId, face, amount) {
    try {
      // Kiểm tra lock trước để tránh race condition
      // Nếu đã lock thì reject ngay, không cần vào withLock
      if (cacheRepository.isLocked(userId)) {
        return { success: false, error: 'ALREADY_PLAYING' };
      }

      // Thực thi game logic trong lock để đảm bảo atomicity
      return await cacheRepository.withLock(userId, async () => {
        // Lấy số dư hiện tại (trong lock để tránh thay đổi giữa chừng)
        const currentBalance = await userRepository.getUserBalance(userId);

        // Validate lại số dư (có thể đã thay đổi từ lúc parse)
        const balanceValidation = validationService.validateBalance(currentBalance, amount);
        if (!balanceValidation.success) {
          return balanceValidation;
        }

        // Random kết quả flip (1 mặt)
        const resultFace = randomFlip();

        // Tính toán thắng/thua
        // - Đúng mặt: nhận 2x tiền cược (bao gồm tiền cược gốc + tiền thắng)
        // - Sai mặt: mất tiền cược
        const isWin = face.toLowerCase() === resultFace.toLowerCase();
        const winnings = isWin ? amount * 2 : 0;

        // coinChange: thay đổi coin
        // Công thức giống baucua: (tiền thắng + tiền cược của cược thắng) - tổng tiền cược
        // - Thắng: (2*amount + amount) - amount = 2*amount (net profit = +amount)
        // - Thua: (0 + 0) - amount = -amount
        const winningBetAmount = isWin ? amount : 0;
        const coinChange = winnings + winningBetAmount - amount;

        // Cập nhật coin atomic (1 query thay vì remove + add)
        // requiredBalance: chỉ check khi trừ coin (coinChange < 0)
        const updateResult = await userRepository.updateCoinsAtomic(
          userId,
          coinChange,
          coinChange < 0 ? amount : 0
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
          face,
          resultFace,
          isWin,
          coinChange
        );

        // Log transaction chỉ khi có thay đổi coin
        // Sử dụng fire-and-forget để không block response
        if (coinChange !== 0) {
          const logPromise =
            coinChange > 0
              ? transactionService.logTransaction({
                  // Thắng: log như nhận coin
                  toUserId: userId,
                  amount: coinChange,
                  type: 'coinflip',
                  description: resultDescription,
                  channelId: null,
                  messageId: null
                })
              : transactionService.logTransaction({
                  // Thua: log như mất coin
                  fromUserId: userId,
                  amount: Math.abs(coinChange), // Dùng giá trị tuyệt đối
                  type: 'coinflip',
                  description: resultDescription,
                  channelId: null,
                  messageId: null
                });

          // Catch error nhưng không throw để không ảnh hưởng đến game
          logPromise.catch(error => {
            logger.error('[CoinflipService] Error logging transaction', error, {
              module: 'CoinflipService',
              function: 'playGame',
              userId
            });
          });
        }

        logger.info(
          `Coinflip game: ${userId} cược ${amount} coin vào ${face}, kết quả: ${resultFace}, coinChange: ${coinChange}`,
          {
            module: 'CoinflipService',
            function: 'playGame',
            userId,
            amount,
            face,
            resultFace,
            coinChange,
            isWin
          }
        );

        return {
          success: true,
          data: {
            face,
            amount,
            resultFace,
            isWin,
            winnings,
            coinChange,
            newBalance
          }
        };
      });
    } catch (error) {
      logger.error('[CoinflipService] Error playing game', error, {
        module: 'CoinflipService',
        function: 'playGame',
        userId
      });
      return { success: false, error: 'SYSTEM_ERROR' };
    }
  }

  /**
   * Định dạng mô tả giao dịch
   */
  #formatTransactionDescription(face, resultFace, isWin, coinChange) {
    const faceStr = getFaceName(face);
    const resultStr = getFaceName(resultFace);
    const status = isWin ? 'Thắng' : 'Thua';
    const changeStr = coinChange >= 0 ? `+${coinChange}` : `${coinChange}`;

    return `Coinflip: Cược ${faceStr} | Kết quả: ${resultStr} | ${status} ${changeStr} ${COIN_CONFIG.EMOJI_MIXX_COIN}`;
  }
}

export const coinflipService = new CoinflipService();
