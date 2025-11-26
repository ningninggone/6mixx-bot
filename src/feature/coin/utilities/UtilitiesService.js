/**
 * Coin Utilities Service
 * Service for coin utilities operations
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

      return { success: false, error: 'DATABASE_ERROR' };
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

      return { success: false, error: 'DATABASE_ERROR' };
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

      return { success: false, error: 'DATABASE_ERROR' };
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

      return { success: false, error: 'DATABASE_ERROR' };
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

      return { success: false, error: 'DATABASE_ERROR' };
    }
  }
}

export const utilitiesService = new UtilitiesService();
