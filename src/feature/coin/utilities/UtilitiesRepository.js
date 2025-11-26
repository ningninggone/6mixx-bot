/**
 * Coin Utilities Repository
 * Database operations for coin utilities
 *
 * IMPORTANT: This feature must remain completely independent and not use
 * any code, functions, or constants from src/commands/ directory.
 * All functionality must be self-contained within the feature.
 */

import { User } from '../../../database/models/User.js';
import { CoinTransaction } from '../../../database/models/CoinTransaction.js';
import { logger } from '../../../shared/utils/logger.js';

class UtilitiesRepository {
  /**
   * Get user by ID
   * @param {string} userId - User ID
   * @returns {Promise<User|null>}
   */
  async getUserById(userId) {
    try {
      const user = await User.findOne({ userId }).lean();
      return user;
    } catch (error) {
      logger.error('Error getting user by ID', error, {
        userId,
        module: 'UtilitiesRepository',
        function: 'getUserById'
      });
      throw error;
    }
  }

  /**
   * Update user balance
   * @param {string} userId - User ID
   * @param {number} amount - Amount to add (can be negative)
   * @returns {Promise<User>}
   */
  async updateUserBalance(userId, amount) {
    try {
      const user = await User.findOneAndUpdate(
        { userId },
        { $inc: { coins: amount } },
        { new: true, upsert: false }
      );

      if (!user) {
        throw new Error('User not found');
      }

      logger.info('User balance updated', {
        userId,
        amount,
        newBalance: user.coins,
        module: 'UtilitiesRepository',
        function: 'updateUserBalance'
      });

      return user;
    } catch (error) {
      logger.error('Error updating user balance', error, {
        userId,
        amount,
        module: 'UtilitiesRepository',
        function: 'updateUserBalance'
      });
      throw error;
    }
  }

  /**
   * Update user last daily claim
   * @param {string} userId - User ID
   * @param {Date} claimDate - Claim date
   * @returns {Promise<User>}
   */
  async updateLastDailyClaim(userId, claimDate) {
    try {
      const user = await User.findOneAndUpdate(
        { userId },
        { $set: { lastDailyClaimAt: claimDate } },
        { new: true, upsert: false }
      );

      if (!user) {
        throw new Error('User not found');
      }

      logger.info('User last daily claim updated', {
        userId,
        claimDate,
        module: 'UtilitiesRepository',
        function: 'updateLastDailyClaim'
      });

      return user;
    } catch (error) {
      logger.error('Error updating last daily claim', error, {
        userId,
        claimDate,
        module: 'UtilitiesRepository',
        function: 'updateLastDailyClaim'
      });
      throw error;
    }
  }

  /**
   * Create transaction record
   * @param {Object} transactionData - Transaction data
   * @returns {Promise<Transaction>}
   */
  async createTransaction(transactionData) {
    try {
      const transaction = new CoinTransaction({
        ...transactionData,
        timestamp: new Date()
      });

      await transaction.save();

      logger.info('Transaction created', {
        transactionId: transaction._id,
        toUserId: transactionData.toUserId,
        fromUserId: transactionData.fromUserId,
        amount: transactionData.amount,
        type: transactionData.type,
        module: 'UtilitiesRepository',
        function: 'createTransaction'
      });

      return transaction;
    } catch (error) {
      logger.error('Error creating transaction', error, {
        transactionData,
        module: 'UtilitiesRepository',
        function: 'createTransaction'
      });
      throw error;
    }
  }

  /**
   * Get user rank by VIP level first, then by balance
   * @param {string} userId - User ID
   * @returns {Promise<number>}
   */
  async getUserRank(userId) {
    try {
      const user = await User.findOne({ userId }).select('vipLevel coins').lean();
      if (!user) {
        throw new Error('User not found');
      }

      // Count users with higher VIP level
      const higherVipUsers = await User.countDocuments({
        vipLevel: { $gt: user.vipLevel || 0 }
      });

      // Count users with same VIP level but higher coins
      const sameVipHigherCoinsUsers = await User.countDocuments({
        vipLevel: user.vipLevel || 0,
        coins: { $gt: user.coins || 0 }
      });

      const rank = higherVipUsers + sameVipHigherCoinsUsers + 1;

      return rank;
    } catch (error) {
      logger.error('Error getting user rank', error, {
        userId,
        module: 'UtilitiesRepository',
        function: 'getUserRank'
      });
      throw error;
    }
  }

  /**
   * Get leaderboard with pagination (VIP level first, then coins)
   * @param {number} skip - Number of documents to skip
   * @param {number} limit - Number of documents to return
   * @returns {Promise<Array>} Array of users with rank
   */
  async getLeaderboard(skip = 0, limit = 10) {
    try {
      // Get users sorted by VIP level desc, then coins desc
      const users = await User.find({})
        .select('userId vipLevel coins')
        .sort({ vipLevel: -1, coins: -1 })
        .skip(skip)
        .limit(limit)
        .lean();

      // Add rank to each user
      const rankedUsers = [];
      for (let i = 0; i < users.length; i++) {
        const user = users[i];
        const rank = skip + i + 1; // Calculate rank based on position
        rankedUsers.push({
          userId: user.userId,
          vipLevel: user.vipLevel || 0,
          coins: user.coins || 0,
          rank: rank
        });
      }

      return rankedUsers;
    } catch (error) {
      logger.error('Error getting leaderboard', error, {
        skip,
        limit,
        module: 'UtilitiesRepository',
        function: 'getLeaderboard'
      });
      throw error;
    }
  }

  /**
   * Get total number of users
   * @returns {Promise<number>}
   */
  async getTotalUsers() {
    try {
      return await User.countDocuments({});
    } catch (error) {
      logger.error('Error getting total users', error, {
        module: 'UtilitiesRepository',
        function: 'getTotalUsers'
      });
      throw error;
    }
  }

  /**
   * Get transaction history for user with filtering and pagination
   * @param {string} userId - User ID
   * @param {string} filter - Filter: 'all', 'incoming', 'outgoing'
   * @param {number} skip - Number of documents to skip
   * @param {number} limit - Number of documents to return
   * @returns {Promise<{transactions: Array, totalTransactions: number}>}
   */
  async getTransactionHistory(userId, filter, skip, limit) {
    try {
      let query = {};

      // Build query based on filter
      switch (filter) {
        case 'incoming':
          query.toUserId = userId;
          break;
        case 'outgoing':
          query.fromUserId = userId;
          break;
        case 'all':
        default:
          query.$or = [
            { toUserId: userId },
            { fromUserId: userId }
          ];
          break;
      }

      // Get transactions with pagination
      const transactions = await CoinTransaction.find(query)
        .sort({ timestamp: -1 }) // Newest first
        .skip(skip)
        .limit(limit)
        .lean();

      // Get total count
      const totalTransactions = await CoinTransaction.countDocuments(query);

      return {
        transactions,
        totalTransactions
      };
    } catch (error) {
      logger.error('Error getting transaction history', error, {
        userId,
        filter,
        skip,
        limit,
        module: 'UtilitiesRepository',
        function: 'getTransactionHistory'
      });
      throw error;
    }
  }
}

export const utilitiesRepository = new UtilitiesRepository();
