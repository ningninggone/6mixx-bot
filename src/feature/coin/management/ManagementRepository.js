/**
 * Admin Coin Repository
 * Unified database operations for admin coin operations (add/remove)
 */

import mongoose from 'mongoose';
import { User } from '../../../database/models/User.js';
import { CoinTransaction } from '../../../database/models/CoinTransaction.js';
import { logger } from '../../../shared/utils/logger.js';

class ManagementRepository {
  /**
   * Get user balance with upsert option
   * @param {string} userId - User ID
   * @param {boolean} upsert - Whether to create user if not exists (for add operations)
   * @returns {Promise<{success: boolean, balance?: number, error?: string}>}
   */
  async getUserBalance(userId, upsert = false) {
    try {
      if (upsert) {
        // For add operations - create user if not exists
        const user = await User.findOneAndUpdate(
          { userId },
          { $setOnInsert: { coins: 0 } },
          { upsert: true, new: true, lean: true }
        );

        return {
          success: true,
          balance: user.coins || 0
        };
      } else {
        // For remove operations - don't create user
        const user = await User.findOne({ userId }).select('coins');
        return {
          success: true,
          balance: user ? user.coins : null
        };
      }
    } catch (error) {
      logger.error('Error getting user balance', error, {
        userId,
        upsert,
        module: 'AdminRepository',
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
   * Modify user coins (add or remove)
   * @param {string} userId - Target user ID
   * @param {number} amount - Amount to modify (+ for add, - for remove)
   * @param {string} operationType - 'admin_add' or 'admin_remove'
   * @param {string} adminId - Admin performing the operation
   * @param {string} transactionId - Unique transaction ID
   * @returns {Promise<{success: boolean, data?: object, error?: string}>}
   */
  async modifyCoins(userId, amount, operationType, adminId, transactionId) {
    const session = await mongoose.startSession();

    try {
      logger.info(`Starting ${operationType.toLowerCase()} operation`, {
        transactionId,
        userId,
        amount,
        operationType,
        adminId,
        module: 'AdminRepository',
        function: 'modifyCoins'
      });

      const result = await session.withTransaction(async () => {
        // For remove operations, check user exists first
        if (operationType === 'admin_remove') {
          const user = await User.findOne({ userId }).session(session);
          if (!user) {
            throw new Error('User not found');
          }

          if (user.coins < Math.abs(amount)) {
            throw new Error('Insufficient balance');
          }
        }

        // Update user balance
        const updateResult = await User.findOneAndUpdate(
          { userId },
          { $inc: { coins: amount } },
          {
            upsert: operationType === 'admin_add', // Only upsert for add operations
            session,
            new: true,
            setDefaultsOnInsert:
              operationType === 'admin_add'
                ? {
                    vipLevel: 0,
                    lastCoinAwardAt: new Date(),
                    dailyIncome: 0,
                    lastDailyClaimAt: new Date(),
                    dailyTransferAmount: 0,
                    lastTransferDate: null
                  }
                : undefined
          }
        );

        // Create transaction record
        const transaction = new CoinTransaction({
          transactionId,
          fromUserId: operationType === 'admin_remove' ? userId : null,
          toUserId: operationType === 'admin_add' ? userId : null,
          amount: amount,
          type: operationType,
          description:
            operationType === 'admin_add'
              ? `Admin added ${amount} coins`
              : `Admin removed ${Math.abs(amount)} coins`,
          timestamp: new Date(),
          fee: 0,
          status: 'COMPLETED'
        });

        await transaction.save({ session });

        return {
          newBalance: updateResult.coins,
          transactionId: transaction.transactionId
        };
      });

      logger.info(`${operationType} operation completed successfully`, {
        transactionId,
        userId,
        amount,
        operationType,
        newBalance: result.newBalance,
        module: 'AdminRepository',
        function: 'modifyCoins'
      });

      return {
        success: true,
        data: result
      };
    } catch (error) {
      logger.error(`${operationType} operation failed`, error, {
        transactionId,
        userId,
        amount,
        operationType,
        module: 'AdminRepository',
        function: 'modifyCoins',
        errorType: `${operationType}_OPERATION_ERROR`
      });

      return {
        success: false,
        error: error.message || `Không thể thực hiện giao dịch ${operationType.toLowerCase()}`
      };
    } finally {
      await session.endSession();
    }
  }

  /**
   * Check if user exists and has sufficient balance for remove operations
   * @param {string} userId - User ID
   * @param {number} amount - Amount to check
   * @returns {Promise<{exists: boolean, sufficient: boolean, currentBalance?: number}>}
   */
  async checkUserBalance(userId, amount) {
    try {
      const user = await User.findOne({ userId }).select('coins');
      if (!user) {
        return { exists: false, sufficient: false };
      }

      return {
        exists: true,
        sufficient: user.coins >= amount,
        currentBalance: user.coins
      };
    } catch (error) {
      logger.error('Failed to check user balance', error, {
        userId,
        amount,
        module: 'AdminRepository',
        function: 'checkUserBalance',
        errorType: 'BALANCE_CHECK_ERROR'
      });

      return { exists: false, sufficient: false };
    }
  }

  /**
   * Check if user exists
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
        module: 'AdminRepository',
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

export const managementRepository = new ManagementRepository();
