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

        // coinChange: thay đổi coin để cập nhật database
        // Yêu cầu:
        // - Số dư ban đầu: 212.426, cược 10k
        // - Thắng: số dư mới = 222.426 (net profit +10k)
        // - Thua: số dư mới = 202.426 (mất -10k)
        //
        // Logic: Tiền cược chưa được trừ trong database, nên:
        // - Thắng: coinChange = +amount (net profit) → số dư = 212.426 + 10k = 222.426 ✓
        // - Thua: coinChange = -amount → số dư = 212.426 - 10k = 202.426 ✓
        const coinChange = isWin ? amount : -amount;

        // netProfit: lợi nhuận ròng để hiển thị (giống coinChange)
        const netProfit = coinChange;

        // Cập nhật coin atomic (1 query thay vì remove + add)
        // requiredBalance: chỉ check khi trừ coin (coinChange < 0 hoặc khi thắng cần đảm bảo có đủ tiền để trừ trước)
        // Khi thắng: coinChange = +amount, nhưng cần trừ amount trước rồi mới cộng 2*amount
        // Vậy cần đảm bảo số dư >= amount trước khi update
        const updateResult = await userRepository.updateCoinsAtomic(
          userId,
          coinChange,
          amount // Luôn cần đảm bảo có đủ tiền để trừ tiền cược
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

        // Format mô tả giao dịch để log (dùng netProfit để hiển thị đúng)
        const resultDescription = this.#formatTransactionDescription(
          face,
          resultFace,
          isWin,
          netProfit
        );

        // Log transaction (luôn log vì luôn có thay đổi coin)
        // Sử dụng fire-and-forget để không block response
        const logPromise = isWin
          ? transactionService.logTransaction({
              // Thắng: log net profit (+amount) để hiển thị đúng trong coinlog
              toUserId: userId,
              amount: amount, // Log net profit, không phải 2*amount
              type: 'coinflip',
              description: resultDescription,
              channelId: null,
              messageId: null
            })
          : transactionService.logTransaction({
              // Thua: log như mất coin (amount)
              fromUserId: userId,
              amount: amount,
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

        logger.info(
          `Coinflip game: ${userId} cược ${amount} coin vào ${face}, kết quả: ${resultFace}, coinChange: ${coinChange}, netProfit: ${netProfit}`,
          {
            module: 'CoinflipService',
            function: 'playGame',
            userId,
            amount,
            face,
            resultFace,
            coinChange,
            netProfit,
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
            coinChange: netProfit, // Trả về netProfit để hiển thị đúng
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
   * @param {string} face - Mặt đã cược
   * @param {string} resultFace - Mặt kết quả
   * @param {boolean} isWin - Thắng hay thua
   * @param {number} netProfit - Lợi nhuận ròng (để hiển thị)
   */
  #formatTransactionDescription(face, resultFace, isWin, netProfit) {
    const faceStr = getFaceName(face);
    const resultStr = getFaceName(resultFace);
    const status = isWin ? 'Thắng' : 'Thua';
    const changeStr = netProfit >= 0 ? `+${netProfit}` : `${netProfit}`;

    return `Coinflip: Cược ${faceStr} | Kết quả: ${resultStr} | ${status} ${changeStr} ${COIN_CONFIG.EMOJI_MIXX_COIN}`;
  }
}

export const coinflipService = new CoinflipService();
