import { CoinTransaction } from '../../../database/models/CoinTransaction.js';
import { logger } from '../../../utils/logger.js';

/**
 * TransactionRepository - Data access layer for CoinTransaction model
 * Singleton pattern
 *
 * Responsibilities:
 * - All database operations for CoinTransaction
 * - Transaction logging
 * - Transaction history queries
 */
class TransactionRepository {
  /**
   * Create a new transaction
   * @param {Object} data - Transaction data
   * @returns {Promise<{success: boolean, transaction?: Object, error?: string}>}
   */
  async createTransaction(data) {
    try {
      const transaction = new CoinTransaction(data);
      const saved = await transaction.save();
      return { success: true, transaction: saved.toObject() };
    } catch (error) {
      logger.error('[TransactionRepository] Error creating transaction', error, {
        module: 'TransactionRepository',
        function: 'createTransaction'
      });
      return { success: false, error: 'DATABASE_ERROR' };
    }
  }

  /**
   * Get transaction history for user
   * @param {string} userId - Discord user ID
   * @param {string} filter - Filter type: 'all', 'incoming', 'outgoing'
   * @param {number} page - Page number (1-based)
   * @param {number} limit - Items per page
   * @returns {Promise<{transactions: Array, totalTransactions: number, totalPages: number}>}
   */
  async getTransactionHistory(userId, filter = 'all', page = 1, limit = 10) {
    try {
      page = Math.max(1, parseInt(page));
      limit = Math.min(100, Math.max(1, parseInt(limit)));

      const query = this._buildTransactionQuery(userId, filter);
      const skip = (page - 1) * limit;

      const [transactions, totalTransactions] = await Promise.all([
        CoinTransaction.find(query)
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(limit)
          .select('-__v')
          .lean(),
        CoinTransaction.countDocuments(query)
      ]);

      return {
        transactions,
        totalTransactions,
        totalPages: Math.ceil(totalTransactions / limit),
        currentPage: page
      };
    } catch (error) {
      logger.error('[TransactionRepository] Error', error, {
        module: 'TransactionRepository',
        function: 'getTransactionHistory',
        userId
      });
      throw error;
    }
  }

  _buildTransactionQuery(userId, filter) {
    switch (filter) {
      case 'incoming':
        // Tất cả giao dịch mà user là người nhận (bao gồm admin_add)
        return {
          toUserId: userId
        };

      case 'outgoing':
        // Tất cả giao dịch mà user là người chuyển (bao gồm admin_remove)
        return {
          fromUserId: userId
        };

      case 'all':
      default:
        // Tất cả giao dịch liên quan đến user
        return {
          $or: [{ toUserId: userId }, { fromUserId: userId }]
        };
    }
  }

  /**
   * Count transactions matching query
   * @param {Object} query - MongoDB query
   * @returns {Promise<number>}
   */
  async countTransactions(query) {
    try {
      const count = await CoinTransaction.countDocuments(query);
      return count;
    } catch (error) {
      logger.error('[TransactionRepository] Error counting transactions', error, {
        module: 'TransactionRepository',
        function: 'countTransactions'
      });
      return 0;
    }
  }
}

export const transactionRepository = new TransactionRepository();
