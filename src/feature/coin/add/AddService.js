/**
 * Add Coin Service
 * Business logic for adding coins to user accounts
 */

import { addRepository } from './AddRepository.js';
import { validateAddAmount, generateAddTransactionId } from './utils.js';
import { logger } from '../../../shared/utils/logger.js';

class AddService {
  /**
   * Execute coin add operation
   * @param {string} adminId - Admin performing the operation
   * @param {string} targetUserId - Target user to add coins to
   * @param {number} amount - Amount of coins to add
   * @returns {Promise<{success: boolean, data?: object, error?: string}>}
   */
  async executeAdd(adminId, targetUserId, amount) {
    try {
      const transactionId = generateAddTransactionId(adminId, targetUserId, amount);

      logger.info('Starting add operation', {
        transactionId,
        adminId,
        targetUserId,
        amount,
        module: 'AddService',
        function: 'executeAdd'
      });

      // Validate amount
      const amountValidation = validateAddAmount(amount);
      if (!amountValidation.success) {
        logger.warn('Amount validation failed', {
          transactionId,
          adminId,
          targetUserId,
          amount,
          reason: amountValidation.error,
          module: 'AddService',
          function: 'executeAdd'
        });

        return {
          success: false,
          error: amountValidation.error
        };
      }

      // Get current balance for confirmation
      const balanceResult = await addRepository.getUserBalance(targetUserId);
      if (!balanceResult.success) {
        logger.error('Failed to get current balance', balanceResult.error, {
          transactionId,
          adminId,
          targetUserId,
          module: 'AddService',
          function: 'executeAdd'
        });

        return {
          success: false,
          error: 'BALANCE_CHECK_ERROR'
        };
      }

      const currentBalance = balanceResult.balance;
      const newBalance = currentBalance + amount;

      // Execute add operation
      const addResult = await addRepository.addCoins(targetUserId, amount, adminId, transactionId);
      if (!addResult.success) {
        logger.error('Add operation failed', addResult.error, {
          transactionId,
          adminId,
          targetUserId,
          amount,
          module: 'AddService',
          function: 'executeAdd',
          errorType: addResult.error
        });

        return {
          success: false,
          error: addResult.error
        };
      }

      logger.info('Add operation completed successfully', {
        transactionId,
        adminId,
        targetUserId,
        amount,
        currentBalance,
        newBalance,
        module: 'AddService',
        function: 'executeAdd'
      });

      return {
        success: true,
        data: {
          transactionId,
          amount,
          currentBalance,
          newBalance,
          adminId,
          targetUserId
        }
      };

    } catch (error) {
      logger.error('Critical error in add service', error, {
        adminId,
        targetUserId,
        amount,
        module: 'AddService',
        function: 'executeAdd',
        errorType: 'SERVICE_ERROR'
      });

      return {
        success: false,
        error: 'SERVICE_ERROR'
      };
    }
  }

  /**
   * Validate add operation prerequisites
   * @param {string} adminId - Admin user ID
   * @param {string} targetUserId - Target user ID
   * @param {number} amount - Amount to add
   * @returns {Promise<{success: boolean, data?: object, error?: string}>}
   */
  async validateAddOperation(adminId, targetUserId, amount) {
    try {
      logger.info('Validating add operation', {
        adminId,
        targetUserId,
        amount,
        module: 'AddService',
        function: 'validateAddOperation'
      });

      // Validate amount
      const amountValidation = validateAddAmount(amount);
      if (!amountValidation.success) {
        return {
          success: false,
          error: amountValidation.error
        };
      }

      // Get current balance
      const balanceResult = await addRepository.getUserBalance(targetUserId);
      if (!balanceResult.success) {
        return {
          success: false,
          error: 'BALANCE_CHECK_ERROR'
        };
      }

      const currentBalance = balanceResult.balance;
      const newBalance = currentBalance + amount;

      logger.info('Add operation validation passed', {
        adminId,
        targetUserId,
        amount,
        currentBalance,
        newBalance,
        module: 'AddService',
        function: 'validateAddOperation'
      });

      return {
        success: true,
        data: {
          currentBalance,
          newBalance
        }
      };

    } catch (error) {
      logger.error('Error validating add operation', error, {
        adminId,
        targetUserId,
        amount,
        module: 'AddService',
        function: 'validateAddOperation'
      });

      return {
        success: false,
        error: 'VALIDATION_ERROR'
      };
    }
  }

  /**
   * Get user balance
   * @param {string} userId - User ID
   * @returns {Promise<{success: boolean, balance?: number, error?: string}>}
   */
  async getUserBalance(userId) {
    try {
      const result = await addRepository.getUserBalance(userId);

      logger.info('Retrieved user balance', {
        userId,
        balance: result.balance,
        module: 'AddService',
        function: 'getUserBalance'
      });

      return result;
    } catch (error) {
      logger.error('Error getting user balance', error, {
        userId,
        module: 'AddService',
        function: 'getUserBalance'
      });

      return {
        success: false,
        error: 'BALANCE_ERROR'
      };
    }
  }
}

export const addService = new AddService();
