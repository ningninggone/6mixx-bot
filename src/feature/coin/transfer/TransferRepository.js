/**
 * Transfer Repository - Data access layer for transfer operations
 * Handles all database operations related to coin transfers
 */

import mongoose from 'mongoose';
import { User } from '../../../database/models/User.js';
import { CoinTransaction } from '../../../database/models/CoinTransaction.js';
import { TRANSFER_CONFIG } from './config.js';
import { logger } from '../../../shared/utils/logger.js';

class TransferRepository {
  /**
   * Transfer coins between users
   * @param {string} fromUserId - Sender user ID
   * @param {string} toUserId - Receiver user ID
   * @param {number} amount - Amount to transfer
   * @param {number} fee - Transfer fee
   * @param {string} adminId - Admin performing transfer (optional)
   * @returns {Promise<{success: boolean, data?: object, error?: string}>}
   */
  async transferCoins(fromUserId, toUserId, amount, fee = 0, adminId = null) {
    const session = await mongoose.startSession();
    session.startTransaction({ maxTimeMS: TRANSFER_CONFIG.TRANSFER_TRANSACTION_TIMEOUT });

    try {
      logger.info('Starting atomic coin transfer', {
        fromUserId,
        toUserId,
        amount,
        adminId,
        module: 'TransferRepository',
        function: 'transferCoins',
        operation: 'atomic_transaction'
      });

      // Check sender balance and deduct coins atomically
      const senderUpdate = await User.findOneAndUpdate(
        { userId: fromUserId, coins: { $gte: amount } },
        { $inc: { coins: -amount } },
        { new: true, session }
      );

      if (!senderUpdate) {
        await session.abortTransaction();
        logger.warn('TransferRepository: Insufficient balance or user not found', {
          fromUserId,
          amount
        });
        return { success: false, error: 'INSUFFICIENT_BALANCE' };
      }

      // Add coins to receiver atomically
      const receiverUpdate = await User.findOneAndUpdate(
        { userId: toUserId },
        { $inc: { coins: amount } },
        { new: true, session, upsert: true }
      );

      if (!receiverUpdate) {
        await session.abortTransaction();
        logger.error('TransferRepository: Failed to add coins to receiver, rolling back', {
          toUserId,
          amount
        });
        return { success: false, error: 'RECEIVER_UPDATE_FAILED' };
      }

      // Log transaction atomically
      const transaction = await CoinTransaction.create(
        [
          {
            fromUserId: fromUserId,
            toUserId: toUserId,
            amount: amount,
            type: adminId ? 'admin_transfer' : 'transfer',
            description: `${amount}|${fee}`
          }
        ],
        { session }
      );

      await session.commitTransaction();

      logger.info('TransferRepository: Transfer completed successfully', {
        fromUserId,
        toUserId,
        amount,
        senderBalance: senderUpdate.coins,
        receiverBalance: receiverUpdate.coins,
        transactionId: transaction[0]._id
      });

      return {
        success: true,
        data: {
          transactionId: transaction[0]._id,
          senderBalance: senderUpdate.coins,
          receiverBalance: receiverUpdate.coins
        }
      };
    } catch (error) {
      await session.abortTransaction();
      logger.error('TransferRepository: Error during coin transfer transaction', error, {
        fromUserId,
        toUserId,
        amount,
        adminId
      });
      return { success: false, error: 'DATABASE_ERROR' };
    } finally {
      session.endSession();
    }
  }

  /**
   * Get user balance
   * @param {string} userId - User ID
   * @returns {Promise<{success: boolean, balance: number, error?: string}>}
   */
  async getUserBalance(userId) {
    try {
      // Tạo user nếu chưa có với balance mặc định
      const user = await User.findOneAndUpdate(
        { userId },
        { $setOnInsert: { coins: 0 } },
        { upsert: true, new: true, lean: true }
      );
      return { success: true, balance: user.coins || 0 };
    } catch (error) {
      logger.error('TransferRepository: Error getting user balance', error, { userId });
      return { success: false, balance: 0, error: 'DATABASE_ERROR' };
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
      // Tạo user nếu chưa có với VIP level mặc định
      const user = await User.findOneAndUpdate(
        { userId },
        { $setOnInsert: { vipLevel: 0 } },
        { upsert: true, new: true, lean: true }
      );

      const vipLevel = user.vipLevel || 0;
      const { getVipLevelByUserLevel } = await import('../../../shared/constants/vip.js');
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
      logger.error('TransferRepository: Error getting user VIP info', error, { userId });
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
      // Tạo user nếu chưa có với transfer stats mặc định
      const user = await User.findOneAndUpdate(
        { userId },
        {
          $setOnInsert: {
            dailyTransferAmount: 0,
            lastTransferDate: null
          }
        },
        { upsert: true, new: true, lean: true }
      );

      let dailyTransferAmount = user.dailyTransferAmount || 0;
      let lastTransferDate = user.lastTransferDate;

      if (user.lastTransferDate !== today) {
        dailyTransferAmount = 0;
        lastTransferDate = today;
        await User.findOneAndUpdate(
          { userId },
          { dailyTransferAmount: 0, lastTransferDate: today }
        );
      }

      return { success: true, dailyTransferAmount, lastTransferDate };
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
      const result = await User.findOneAndUpdate(
        { userId, coins: { $gte: amount } },
        { $inc: { coins: -amount } },
        { new: true }
      );
      if (!result) {
        return { success: false, error: 'INSUFFICIENT_BALANCE' };
      }
      logger.info('TransferRepository: Coins burned for fee', { userId, amount });
      return { success: true };
    } catch (error) {
      logger.error('TransferRepository: Error burning coins', error, { userId, amount });
      return { success: false, error: 'DATABASE_ERROR' };
    }
  }
}

export const transferRepository = new TransferRepository();
