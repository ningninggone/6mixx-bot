/**
 * Transfer Repository - Data access layer for transfer operations
 * Handles all database operations related to coin transfers
 */

import { transactionRepository } from '../../repositories/index.js';
import { userRepository } from '../../repositories/index.js';
import { User } from '../../../../database/models/User.js';
import { logger } from '../../../../utils/logger.js';

class TransferRepository {
  /**
   * Transfer coins between users
   * @param {string} fromUserId - Sender user ID
   * @param {string} toUserId - Receiver user ID
   * @param {number} amount - Amount to transfer
   * @param {string} adminId - Admin performing transfer (optional)
   * @returns {Promise<{success: boolean, data?: object, error?: string}>}
   */
  async transferCoins(fromUserId, toUserId, amount, adminId = null) {
    try {
      logger.info('TransferRepository: Transferring coins', {
        fromUserId,
        toUserId,
        amount,
        adminId
      });

      // Check sender balance
      const senderBalance = await userRepository.getUserBalance(fromUserId);
      if (senderBalance < amount) {
        return {
          success: false,
          error: 'INSUFFICIENT_BALANCE',
          currentBalance: senderBalance
        };
      }

      // Deduct from sender
      const senderResult = await userRepository.removeCoins(fromUserId, amount);
      if (!senderResult.success) {
        return { success: false, error: senderResult.error };
      }

      // Add to receiver
      const receiverResult = await userRepository.addCoins(toUserId, amount);
      if (!receiverResult.success) {
        // Rollback sender - critical for data consistency
        await userRepository.addCoins(fromUserId, amount);
        logger.error('TransferRepository: Failed to add coins to receiver, rolled back sender', {
          fromUserId,
          toUserId,
          amount
        });
        return { success: false, error: 'RECEIVER_UPDATE_FAILED' };
      }

      // Log transaction
      const transactionData = {
        fromUserId,
        toUserId,
        amount,
        type: adminId ? 'admin_transfer' : 'transfer',
        description: adminId || null
      };

      const transactionResult = await transactionRepository.createTransaction(transactionData);
      if (!transactionResult.success) {
        logger.warn('TransferRepository: Failed to log transaction, but transfer succeeded', {
          fromUserId,
          toUserId,
          amount
        });
      }

      logger.info('TransferRepository: Transfer successful', {
        fromUserId,
        toUserId,
        amount,
        senderBalance: senderResult.newBalance,
        receiverBalance: receiverResult.newBalance,
        transactionId: transactionResult.data?.id
      });

      return {
        success: true,
        data: {
          transactionId: transactionResult.data?.id || null,
          senderBalance: senderResult.newBalance,
          receiverBalance: receiverResult.newBalance
        }
      };
    } catch (error) {
      logger.error('TransferRepository: Error transferring coins', error, {
        fromUserId,
        toUserId,
        amount,
        adminId
      });
      return {
        success: false,
        error: 'DATABASE_ERROR'
      };
    }
  }

  /**
   * Get user balance
   * @param {string} userId - User ID
   * @returns {Promise<{success: boolean, balance: number, error?: string}>}
   */
  async getUserBalance(userId) {
    try {
      const balance = await userRepository.getUserBalance(userId);
      return {
        success: true,
        balance: balance || 0
      };
    } catch (error) {
      logger.error('TransferRepository: Error getting user balance', error, {
        userId
      });
      return {
        success: false,
        balance: 0,
        error: 'DATABASE_ERROR'
      };
    }
  }

  /**
   * Update user daily transfer amount
   * @param {string} userId - User ID
   * @param {number} amount - Amount to add to daily transfer
   * @param {string} today - Today's date string
   * @returns {Promise<{success: boolean, error?: string}>}
   */
  async updateDailyTransferAmount(userId, amount, today) {
    try {
      await User.findOneAndUpdate(
        { userId },
        {
          $inc: { dailyTransferAmount: amount },
          $set: { lastTransferDate: today }
        },
        { upsert: true, new: true }
      );
      logger.info('TransferRepository: Updated daily transfer amount', {
        userId,
        amount,
        today
      });
      return { success: true };
    } catch (error) {
      logger.error('TransferRepository: Error updating daily transfer amount', error, {
        userId,
        amount,
        today
      });
      return {
        success: false,
        error: 'DATABASE_ERROR'
      };
    }
  }

  /**
   * Get user VIP level and transfer limits
   * @param {string} userId - User ID
   * @returns {Promise<{success: boolean, vipLevel: number, dailyTransferLimit: number, transferFee: number, error?: string}>}
   */
  async getUserVipInfo(userId) {
    try {
      const user = await userRepository.findByUserId(userId);
      if (!user) {
        return {
          success: false,
          vipLevel: 0,
          dailyTransferLimit: 0,
          transferFee: 0,
          error: 'USER_NOT_FOUND'
        };
      }

      const vipLevel = user.vipLevel || 0;

      // Import VIP utility here to avoid circular dependencies
      const { getVipLevelByUserLevel } = await import('../../utils/vip.js');
      const vipData = getVipLevelByUserLevel(vipLevel);

      if (!vipData) {
        logger.warn('TransferRepository: Invalid VIP data for level', { vipLevel });
        return {
          success: false,
          vipLevel: 0,
          dailyTransferLimit: 0,
          transferFee: 0,
          error: 'INVALID_VIP_LEVEL'
        };
      }

      return {
        success: true,
        vipLevel,
        dailyTransferLimit: vipData.dailyTransferLimit,
        transferFee: vipData.transferFee
      };
    } catch (error) {
      logger.error('TransferRepository: Error getting user VIP info', error, {
        userId
      });
      return {
        success: false,
        vipLevel: 0,
        dailyTransferLimit: 0,
        transferFee: 0,
        error: 'DATABASE_ERROR'
      };
    }
  }

  /**
   * Get user daily transfer statistics
   * @param {string} userId - User ID
   * @param {string} today - Today's date string
   * @returns {Promise<{success: boolean, dailyTransferAmount: number, lastTransferDate: string, error?: string}>}
   */
  async getUserTransferStats(userId, today) {
    try {
      const user = await userRepository.findByUserId(userId);
      if (!user) {
        return {
          success: false,
          dailyTransferAmount: 0,
          lastTransferDate: null,
          error: 'USER_NOT_FOUND'
        };
      }

      // Reset daily transfer amount if it's a new day
      let dailyTransferAmount = user.dailyTransferAmount || 0;
      let lastTransferDate = user.lastTransferDate;

      if (user.lastTransferDate !== today) {
        // Reset for new day
        dailyTransferAmount = 0;
        lastTransferDate = today;

        // Update the user record with reset values
        await userRepository.updateUser(userId, {
          dailyTransferAmount: 0,
          lastTransferDate: today
        });
      }

      return {
        success: true,
        dailyTransferAmount,
        lastTransferDate
      };
    } catch (error) {
      logger.error('TransferRepository: Error getting user transfer stats', error, {
        userId,
        today
      });
      return {
        success: false,
        dailyTransferAmount: 0,
        lastTransferDate: null,
        error: 'DATABASE_ERROR'
      };
    }
  }

  /**
   * Burn coins from user (for transfer fees)
   * @param {string} userId - User ID
   * @param {number} amount - Amount to burn
   * @returns {Promise<{success: boolean, error?: string}>}
   */
  async burnCoins(userId, amount) {
    try {
      await userRepository.removeCoins(userId, amount);
      logger.info('TransferRepository: Coins burned for fee', {
        userId,
        amount
      });
      return { success: true };
    } catch (error) {
      logger.error('TransferRepository: Error burning coins', error, {
        userId,
        amount
      });
      return {
        success: false,
        error: 'DATABASE_ERROR'
      };
    }
  }
}

export const transferRepository = new TransferRepository();
