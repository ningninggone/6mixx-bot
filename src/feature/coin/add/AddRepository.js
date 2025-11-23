/**
 * Add Coin Repository
 * Handles database operations for adding coins to user accounts
 */

import mongoose from 'mongoose';
import { User } from '../../../database/models/User.js';
import { CoinTransaction } from '../../../database/models/CoinTransaction.js';
import { ADD_CONFIG } from './config.js';
import { logger } from '../../../shared/utils/logger.js';

class AddRepository {
  /**
   * Add coins to user account
   * @param {string} userId - Target user ID
   * @param {number} amount - Amount to add
   * @param {string} adminId - Admin performing the operation
   * @param {string} transactionId - Unique transaction ID
   * @returns {Promise<{success: boolean, data?: object, error?: string}>}
   */
  async addCoins(userId, amount, adminId, transactionId) {
    const session = await mongoose.startSession();

    try {
      logger.info('Starting coin add operation', {
        transactionId,
        userId,
        amount,
        adminId,
        module: 'AddRepository',
        function: 'addCoins'
      });

      const result = await session.withTransaction(async () => {
        // Update user balance
        const userUpdate = await User.findOneAndUpdate(
          { userId },
          {
            $inc: { coins: amount },
            $setOnInsert: {
              vipLevel: 0,
              lastCoinAwardAt: new Date(),
              dailyIncome: 0,
              lastDailyClaimAt: new Date(),
              dailyTransferAmount: 0,
              lastTransferDate: null
            }
          },
          {
            upsert: true,
            new: true,
            session,
            lean: true
          }
        );

        if (!userUpdate) {
          throw new Error('Failed to update user balance');
        }

        // Log transaction
        const transaction = await CoinTransaction.create([{
          transactionId,
          type: 'ADMIN_ADD',
          fromUserId: adminId,
          toUserId: userId,
          amount,
          balanceBefore: userUpdate.coins - amount,
          balanceAfter: userUpdate.coins,
          description: `Admin ${adminId} added ${amount} coins to user ${userId}`,
          timestamp: new Date()
        }], { session });

        return {
          user: userUpdate,
          transaction: transaction[0],
          newBalance: userUpdate.coins
        };
      }, {
        maxTimeMS: ADD_CONFIG.ADD_TRANSACTION_TIMEOUT
      });

      logger.info('Coin add operation completed successfully', {
        transactionId,
        userId,
        amount,
        newBalance: result.newBalance,
        module: 'AddRepository',
        function: 'addCoins'
      });

      return {
        success: true,
        data: {
          newBalance: result.newBalance,
          transactionId: result.transaction.transactionId
        }
      };

    } catch (error) {
      logger.error('Critical error during coin add operation', error, {
        transactionId,
        userId,
        amount,
        adminId,
        module: 'AddRepository',
        function: 'addCoins',
        errorType: 'ADD_OPERATION_ERROR'
      });

      return {
        success: false,
        error: 'ADD_OPERATION_ERROR'
      };
    } finally {
      await session.endSession();
    }
  }

  /**
   * Get user current balance
   * @param {string} userId - User ID
   * @returns {Promise<{success: boolean, balance?: number, error?: string}>}
   */
  async getUserBalance(userId) {
    try {
      const user = await User.findOneAndUpdate(
        { userId },
        { $setOnInsert: { coins: 0 } },
        { upsert: true, new: true, lean: true }
      );

      return {
        success: true,
        balance: user.coins || 0
      };
    } catch (error) {
      logger.error('Error getting user balance', error, {
        userId,
        module: 'AddRepository',
        function: 'getUserBalance',
        errorType: 'BALANCE_CHECK_ERROR'
      });

      return {
        success: false,
        error: 'BALANCE_CHECK_ERROR'
      };
    }
  }

  /**
   * Check if user exists and get basic info
   * @param {string} userId - User ID
   * @returns {Promise<{success: boolean, exists?: boolean, error?: string}>}
   */
  async userExists(userId) {
    try {
      const user = await User.findOne({ userId }, { _id: 1 }).lean();
      return {
        success: true,
        exists: !!user
      };
    } catch (error) {
      logger.error('Error checking user existence', error, {
        userId,
        module: 'AddRepository',
        function: 'userExists',
        errorType: 'USER_CHECK_ERROR'
      });

      return {
        success: false,
        error: 'USER_CHECK_ERROR'
      };
    }
  }
}

export const addRepository = new AddRepository();
