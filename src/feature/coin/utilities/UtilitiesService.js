/**
 * Coin Utilities Service
 * Service for coin utilities operations
 *
 * IMPORTANT: This feature must remain completely independent and not use
 * any code, functions, or constants from src/commands/ directory.
 * All functionality must be self-contained within the feature.
 */

import { utilitiesRepository } from './UtilitiesRepository.js';
import { logger } from '../../../shared/utils/logger.js';

class UtilitiesService {
  /**
   * Get user balance
   * @param {string} userId - User ID
   * @returns {Promise<{success: boolean, balance?: number, error?: string}>}
   */
  async getUserBalance(userId) {
    try {
      if (!userId) {
        return { success: false, error: 'INVALID_USER_ID' };
      }

      const user = await utilitiesRepository.getUserById(userId);

      if (!user) {
        return { success: false, error: 'USER_NOT_FOUND' };
      }

      logger.info('User balance retrieved', {
        userId,
        balance: user.coins || 0,
        module: 'UtilitiesService',
        function: 'getUserBalance'
      });

      return {
        success: true,
        balance: user.coins || 0
      };
    } catch (error) {
      logger.error('Error getting user balance', error, {
        userId,
        module: 'UtilitiesService',
        function: 'getUserBalance'
      });

      return { success: false, error: 'UNKNOWN_ERROR' };
    }
  }

  /**
   * Update user balance
   * @param {string} userId - User ID
   * @param {number} amount - Amount to add (can be negative)
   * @returns {Promise<{success: boolean, user?: Object, error?: string}>}
   */
  async updateUserBalance(userId, amount) {
    try {
      if (!userId || typeof amount !== 'number') {
        return { success: false, error: 'INVALID_PARAMETERS' };
      }

      const user = await utilitiesRepository.updateUserBalance(userId, amount);

      logger.info('User balance updated', {
        userId,
        amount,
        newBalance: user.coins,
        module: 'UtilitiesService',
        function: 'updateUserBalance'
      });

      return {
        success: true,
        user
      };
    } catch (error) {
      logger.error('Error updating user balance', error, {
        userId,
        amount,
        module: 'UtilitiesService',
        function: 'updateUserBalance'
      });

      return { success: false, error: 'UNKNOWN_ERROR' };
    }
  }

  /**
   * Update last daily claim
   * @param {string} userId - User ID
   * @param {Date} claimDate - Claim date
   * @returns {Promise<{success: boolean, user?: Object, error?: string}>}
   */
  async updateLastDailyClaim(userId, claimDate) {
    try {
      if (!userId || !claimDate) {
        return { success: false, error: 'INVALID_PARAMETERS' };
      }

      const user = await utilitiesRepository.updateLastDailyClaim(userId, claimDate);

      return {
        success: true,
        user
      };
    } catch (error) {
      logger.error('Error updating last daily claim', error, {
        userId,
        claimDate,
        module: 'UtilitiesService',
        function: 'updateLastDailyClaim'
      });

      return { success: false, error: 'UNKNOWN_ERROR' };
    }
  }

  /**
   * Log transaction
   * @param {Object} transactionData - Transaction data
   * @param {string} transactionData.toUserId - Recipient user ID
   * @param {number} transactionData.amount - Transaction amount
   * @param {string} transactionData.type - Transaction type
   * @param {string} transactionData.description - Transaction description
   * @param {string} [transactionData.fromUserId] - Sender user ID
   * @returns {Promise<{success: boolean, transaction?: Object, error?: string}>}
   */
  async logTransaction({ toUserId, amount, type, description, fromUserId = null }) {
    try {
      if (!toUserId || !amount || !type || !description) {
        return { success: false, error: 'INVALID_PARAMETERS' };
      }

      const transaction = await utilitiesRepository.createTransaction({
        toUserId,
        fromUserId,
        amount,
        type,
        description
      });

      return {
        success: true,
        transaction
      };
    } catch (error) {
      logger.error('Error logging transaction', error, {
        toUserId,
        fromUserId,
        amount,
        type,
        module: 'UtilitiesService',
        function: 'logTransaction'
      });

      return { success: false, error: 'UNKNOWN_ERROR' };
    }
  }

  /**
   * Get user rank by balance
   * @param {string} userId - User ID
   * @returns {Promise<{success: boolean, rank?: number, error?: string}>}
   */
  async getUserRank(userId) {
    try {
      if (!userId) {
        return { success: false, error: 'INVALID_USER_ID' };
      }

      const rank = await utilitiesRepository.getUserRank(userId);

      logger.info('User rank retrieved', {
        userId,
        rank,
        module: 'UtilitiesService',
        function: 'getUserRank'
      });

      return {
        success: true,
        rank
      };
    } catch (error) {
      logger.error('Error getting user rank', error, {
        userId,
        module: 'UtilitiesService',
        function: 'getUserRank'
      });

      return { success: false, error: 'UNKNOWN_ERROR' };
    }
  }

  /**
   * Get leaderboard with pagination (VIP level first, then coins)
   * @param {number} page - Page number (1-based)
   * @param {number} limit - Items per page
   * @returns {Promise<{success: boolean, users?: Array, totalPages?: number, error?: string}>}
   */
  async getLeaderboard(page = 1, limit = 10) {
    try {
      if (page < 1 || limit < 1) {
        return { success: false, error: 'INVALID_PARAMETERS' };
      }

      const skip = (page - 1) * limit;

      // Get users sorted by VIP level desc, then coins desc
      const users = await utilitiesRepository.getLeaderboard(skip, limit);

      // Get total count for pagination
      const totalUsers = await utilitiesRepository.getTotalUsers();
      const totalPages = Math.ceil(totalUsers / limit);

      logger.info('Leaderboard retrieved', {
        page,
        limit,
        totalUsers,
        totalPages,
        module: 'UtilitiesService',
        function: 'getLeaderboard'
      });

      return {
        success: true,
        users,
        totalPages,
        currentPage: page,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1
      };
    } catch (error) {
      logger.error('Error getting leaderboard', error, {
        page,
        limit,
        module: 'UtilitiesService',
        function: 'getLeaderboard'
      });

      return { success: false, error: 'UNKNOWN_ERROR' };
    }
  }

  /**
   * Get transaction history for user with pagination and filtering
   * @param {string} userId - User ID
   * @param {string} filter - Filter type: 'all', 'incoming', 'outgoing'
   * @param {number} page - Page number (1-based)
   * @param {number} limit - Items per page
   * @returns {Promise<{success: boolean, transactions?: Array, totalTransactions?: number, totalPages?: number, currentPage?: number, error?: string}>}
   */
  async getTransactionHistory(userId, filter = 'all', page = 1, limit = 10) {
    try {
      if (!userId || page < 1 || limit < 1) {
        return { success: false, error: 'INVALID_PARAMETERS' };
      }

      const skip = (page - 1) * limit;

      // Get transactions with filtering and pagination
      const result = await utilitiesRepository.getTransactionHistory(userId, filter, skip, limit);

      if (!result) {
        return { success: false, error: 'UNKNOWN_ERROR' };
      }

      const totalPages = Math.ceil(result.totalTransactions / limit);

      logger.info('Transaction history retrieved', {
        userId,
        filter,
        page,
        limit,
        totalTransactions: result.totalTransactions,
        totalPages,
        module: 'UtilitiesService',
        function: 'getTransactionHistory'
      });

      return {
        success: true,
        transactions: result.transactions,
        totalTransactions: result.totalTransactions,
        totalPages,
        currentPage: page,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1
      };
    } catch (error) {
      logger.error('Error getting transaction history', error, {
        userId,
        filter,
        page,
        limit,
        module: 'UtilitiesService',
        function: 'getTransactionHistory'
      });

      return { success: false, error: 'UNKNOWN_ERROR' };
    }
  }
}

export const utilitiesService = new UtilitiesService();
