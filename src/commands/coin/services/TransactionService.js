import { transactionRepository } from '../repositories/index.js';
import { logger } from '../../../utils/logger.js';

/**
 * TransactionService - Transaction operations
 * Singleton pattern
 */
class TransactionService {
  /**
   * Log a transaction
   * @param {Object} data - Transaction data
   * @returns {Promise<{success: boolean, transaction?: Object, error?: string}>}
   */
  async logTransaction(data) {
    try {
      const transactionData = {
        ...data
      };

      const result = await transactionRepository.createTransaction(transactionData);
      return result;
    } catch (error) {
      logger.error('[TransactionService] Error logging transaction', error, {
        module: 'TransactionService',
        function: 'logTransaction'
      });
      return { success: false, error: 'TRANSACTION_LOG_FAILED' };
    }
  }

  /**
   * Get transaction history for user
   * @param {string} userId - Discord user ID
   * @param {string} filter - Filter: 'all', 'incoming', 'outgoing'
   * @param {number} page - Page number
   * @param {number} limit - Items per page
   * @param {Object} guild - Discord guild (for username resolution)
   * @returns {Promise<{success: boolean, data?: Object, error?: string}>}
   */
  async getTransactionHistory(userId, filter = 'all', page = 1, limit = 10, guild = null) {
    try {
      const result = await transactionRepository.getTransactionHistory(userId, filter, page, limit);

      // Resolve user display strings if guild provided
      if (guild) {
        for (const transaction of result.transactions) {
          if (transaction.fromUserId && transaction.fromUserId !== userId) {
            transaction.fromUserDisplay = `<@${transaction.fromUserId}>`;
          }
          if (transaction.toUserId && transaction.toUserId !== userId) {
            transaction.toUserDisplay = `<@${transaction.toUserId}>`;
          }
        }
      }

      return {
        success: true,
        data: result
      };
    } catch (error) {
      logger.error('[TransactionService] Error getting transaction history', error, {
        module: 'TransactionService',
        function: 'getTransactionHistory',
        userId
      });
      return { success: false, error: 'HISTORY_FETCH_FAILED' };
    }
  }
}

export const transactionService = new TransactionService();
