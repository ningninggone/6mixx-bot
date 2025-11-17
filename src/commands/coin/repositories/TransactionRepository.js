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
      console.error('[TransactionRepository] Error:', error);
      throw error;
    }
  }

  _buildTransactionQuery(userId, filter) {
    const adminTypes = ['admin_add', 'admin_remove'];

    switch (filter) {
      case 'incoming':
        return {
          toUserId: userId,
          type: { $nin: ['admin_remove', 'transfer'] }
        };

      case 'outgoing':
        return {
          $or: [
            { fromUserId: userId, type: { $nin: adminTypes } },
            { toUserId: userId, type: 'admin_remove' }
          ]
        };

      case 'all':
      default:
        return {
          $or: [{ toUserId: userId }, { fromUserId: userId, type: { $nin: adminTypes } }]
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
      console.error('[TransactionRepository] Error counting transactions:', error);
      return 0;
    }
  }
}

export const transactionRepository = new TransactionRepository();
