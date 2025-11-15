import { CoinTransaction } from '../../../database/models/CoinTransaction.js';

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
      console.error('[TransactionRepository] Error creating transaction:', error);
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
      // Validate
      if (page < 1) page = 1;
      if (limit < 1) limit = 10;

      // Build query based on filter
      let query = {};
      switch (filter) {
        case 'incoming':
          query.toUserId = userId;
          query.type = { $ne: 'admin_remove' };
          break;

        case 'outgoing':
          query.$or = [
            { fromUserId: userId, type: { $nin: ['admin_add', 'admin_remove'] } },
            { toUserId: userId, type: 'admin_remove' }
          ];
          break;

        case 'all':
          query.$or = [
            { toUserId: userId },
            {
              fromUserId: userId,
              type: { $nin: ['admin_add', 'admin_remove'] }
            },
            { toUserId: userId, type: 'admin_remove' }
          ];
          break;
      }

      // Count total
      const totalTransactions = await CoinTransaction.countDocuments(query);
      const totalPages = Math.ceil(totalTransactions / limit);

      // Query with pagination
      const skip = (page - 1) * limit;
      const transactions = await CoinTransaction.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean();

      return {
        transactions,
        totalTransactions,
        totalPages
      };
    } catch (error) {
      console.error('[TransactionRepository] Error getting transaction history:', error);
      return { transactions: [], totalTransactions: 0, totalPages: 0 };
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
      console.error('[TransactionRepository] Error counting transactions:', error);
      return 0;
    }
  }
}

export const transactionRepository = new TransactionRepository();
