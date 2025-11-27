import { CoinTransaction } from '../../../database/models/CoinTransaction.js';
import { logger } from '../../../shared/utils/logger.js';

/**
 * TransactionService - Handles coin transaction logging
 * Singleton pattern
 */
class TransactionService {
  /**
   * Log a coin transaction
   * @param {Object} transactionData - Transaction data
   * @param {string} transactionData.fromUserId - Sender user ID (optional)
   * @param {string} transactionData.toUserId - Receiver user ID (optional)
   * @param {number} transactionData.amount - Transaction amount
   * @param {string} transactionData.type - Transaction type
   * @param {string} transactionData.description - Transaction description (optional)
   * @returns {Promise<boolean>}
   */
  async logTransaction(transactionData) {
    try {
      await CoinTransaction.create({
        ...transactionData,
        timestamp: new Date()
      });

      logger.info(`Transaction logged: ${transactionData.type} - ${transactionData.amount} coins`, {
        module: 'TransactionService',
        function: 'logTransaction',
        ...transactionData
      });

      return true;
    } catch (error) {
      logger.error('[TransactionService] Error logging transaction', error, {
        module: 'TransactionService',
        function: 'logTransaction',
        ...transactionData
      });
      return false;
    }
  }
}

export const transactionService = new TransactionService();
