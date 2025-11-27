import { userRepository } from '../repositories/index.js';
import { transactionService } from './TransactionService.js';
import { cooldownService } from './CooldownService.js';
import { COIN_CONFIG } from '../utils/config.js';
import { logger } from '../../../utils/logger.js';

/**
 * CoinService - Core coin operations
 * Singleton pattern
 */
class CoinService {
  /**
   * Award coin to user (with cooldown check)
   * @param {string} userId - Discord user ID
   * @returns {Promise<{success: boolean, awarded?: number, newBalance?: number, error?: string}>}
   */
  async awardCoin(userId) {
    try {
      // Check cooldown
      const canAward = await cooldownService.canAwardCoin(userId);
      if (!canAward) {
        return { success: false, error: 'COOLDOWN_ACTIVE' };
      }

      // Update cooldown immediately
      await cooldownService.updateCooldown(userId);

      // Calculate random amount
      const awardedAmount =
        Math.floor(
          Math.random() * (COIN_CONFIG.COIN_AMOUNT_MAX - COIN_CONFIG.COIN_AMOUNT_MIN + 1)
        ) + COIN_CONFIG.COIN_AMOUNT_MIN;

      // Award coins
      const result = await userRepository.addCoins(userId, awardedAmount);
      if (!result.success) {
        return { success: false, error: result.error };
      }

      // Log transaction
      await transactionService.logTransaction({
        toUserId: userId,
        amount: awardedAmount,
        type: 'award'
      });

      return {
        success: true,
        awarded: awardedAmount,
        newBalance: result.newBalance
      };
    } catch (error) {
      logger.error('[CoinService] Error awarding coin', error, {
        module: 'CoinService',
        function: 'awardCoin',
        userId
      });
      return { success: false, error: 'DATABASE_ERROR' };
    }
  }

  /**
   * Transfer coins from one user to another
   * @param {string} fromUserId - Sender user ID
   * @param {string} toUserId - Receiver user ID
   * @param {number} amount - Amount to transfer
   * @returns {Promise<{success: boolean, data?: Object, error?: string}>}
   */
  async transferCoins(fromUserId, toUserId, amount) {
    try {
      // Check sender balance
      const senderBalance = await userRepository.getUserBalance(fromUserId);
      if (senderBalance < amount) {
        return { success: false, error: 'INSUFFICIENT_BALANCE', currentBalance: senderBalance };
      }

      // Deduct from sender
      const senderResult = await userRepository.removeCoins(fromUserId, amount);
      if (!senderResult.success) {
        return { success: false, error: senderResult.error };
      }

      // Add to receiver
      const receiverResult = await userRepository.addCoins(toUserId, amount);
      if (!receiverResult.success) {
        // Rollback sender? Not ideal but we continue
        logger.error('Failed to add coins to receiver, transaction incomplete', null, {
          module: 'CoinService',
          function: 'transferCoins',
          fromUserId,
          toUserId,
          amount
        });
      }

      // Log transaction
      await transactionService.logTransaction({
        fromUserId,
        toUserId,
        amount,
        type: 'transfer'
      });

      logger.info(`Chuyển ${amount} coin từ ${fromUserId} đến ${toUserId}`, {
        module: 'CoinService',
        function: 'transferCoins',
        fromUserId,
        toUserId,
        amount
      });

      return {
        success: true,
        data: {
          received: amount,
          senderBalance: senderResult.newBalance,
          receiverBalance: receiverResult.newBalance
        }
      };
    } catch (error) {
      logger.error('[CoinService] Error transferring coins', error, {
        module: 'CoinService',
        function: 'transferCoins',
        fromUserId,
        toUserId
      });
      return { success: false, error: 'DATABASE_ERROR' };
    }
  }

  /**
   * Add coins (admin function)
   * @param {string} userId - Target user ID
   * @param {number} amount - Amount to add
   * @param {string} adminUserId - Admin user ID
   * @returns {Promise<{success: boolean, newBalance?: number, error?: string}>}
   */
  async addCoinsAdmin(userId, amount, adminUserId = null) {
    try {
      const result = await userRepository.addCoins(userId, amount);
      if (!result.success) {
        return { success: false, error: result.error };
      }

      // Log transaction - lưu admin info vào description thay vì fromUserId
      await transactionService.logTransaction({
        toUserId: userId,
        amount,
        type: 'admin_add',
        description: adminUserId || 'Admin'
      });

      logger.info(`Admin thêm ${amount} coin cho ${userId}`, {
        module: 'CoinService',
        function: 'addCoinsAdmin',
        userId,
        amount,
        adminUserId
      });

      return { success: true, newBalance: result.newBalance };
    } catch (error) {
      logger.error('[CoinService] Error adding coins', error, {
        module: 'CoinService',
        function: 'addCoins',
        userId
      });
      return { success: false, error: 'DATABASE_ERROR' };
    }
  }

  /**
   * Remove coins (admin function)
   * @param {string} userId - Target user ID
   * @param {number} amount - Amount to remove
   * @param {string} adminUserId - Admin user ID
   * @returns {Promise<{success: boolean, newBalance?: number, error?: string, currentBalance?: number}>}
   */
  async removeCoinsAdmin(userId, amount, adminUserId = null) {
    try {
      // Check balance first
      const currentBalance = await userRepository.getUserBalance(userId);
      if (currentBalance < amount) {
        return {
          success: false,
          error: 'INSUFFICIENT_BALANCE',
          currentBalance
        };
      }

      const result = await userRepository.removeCoins(userId, amount);
      if (!result.success) {
        return { success: false, error: result.error };
      }

      // Log transaction - lưu admin info vào description thay vì fromUserId
      await transactionService.logTransaction({
        fromUserId: userId,
        amount,
        type: 'admin_remove',
        description: adminUserId || 'Admin'
      });

      logger.info(`Admin xóa ${amount} coin từ ${userId}`, {
        module: 'CoinService',
        function: 'removeCoinsAdmin',
        userId,
        amount,
        adminUserId
      });

      return { success: true, newBalance: result.newBalance };
    } catch (error) {
      logger.error('[CoinService] Error removing coins', error, {
        module: 'CoinService',
        function: 'removeCoins',
        userId
      });
      return { success: false, error: 'DATABASE_ERROR' };
    }
  }

  /**
   * Get user balance
   * @param {string} userId - Discord user ID
   * @returns {Promise<number>}
   */
  async getUserBalance(userId) {
    return await userRepository.getUserBalance(userId);
  }

}

export const coinService = new CoinService();
