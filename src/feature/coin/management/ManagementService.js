/**
 * Admin Coin Service
 * Unified business logic for admin coin operations (add/remove)
 */

import { managementRepository } from './ManagementRepository.js';
import {
  validateAddAmount,
  validateRemoveAmount,
  generateAddTransactionId,
  generateRemoveTransactionId
} from './utils.js';
import { logger } from '../../../shared/utils/logger.js';

class ManagementService {
  /**
   * Execute admin coin operation (add or remove)
   * @param {string} adminId - Admin performing the operation
   * @param {string} targetUserId - Target user to modify coins for
   * @param {number} amount - Amount of coins to modify
   * @param {'ADD'|'REMOVE'} operation - Operation type
   * @returns {Promise<{success: boolean, data?: object, error?: string}>}
   */
  async executeManagementOperation(adminId, targetUserId, amount, operation) {
    try {
      const transactionId =
        operation === 'ADD'
          ? generateAddTransactionId(adminId, targetUserId, amount)
          : generateRemoveTransactionId(adminId, targetUserId, amount);

      logger.info(`Starting ${operation.toLowerCase()} operation`, {
        transactionId,
        adminId,
        targetUserId,
        amount,
        operation,
        module: 'AdminService',
        function: 'executeManagementOperation'
      });

      // Validate amount
      const amountValidation =
        operation === 'ADD' ? validateAddAmount(amount) : validateRemoveAmount(amount);

      if (!amountValidation.success) {
        logger.warn('Amount validation failed', {
          transactionId,
          adminId,
          targetUserId,
          amount,
          operation,
          reason: amountValidation.error,
          module: 'AdminService',
          function: 'executeManagementOperation'
        });

        return {
          success: false,
          error: amountValidation.error
        };
      }

      // Get current balance
      const balanceResult = await managementRepository.getUserBalance(
        targetUserId,
        operation === 'ADD' // upsert only for add operations
      );

      if (!balanceResult.success) {
        logger.error('Failed to get current balance', balanceResult.error, {
          transactionId,
          adminId,
          targetUserId,
          operation,
          module: 'AdminService',
          function: 'executeManagementOperation'
        });

        return {
          success: false,
          error: operation === 'ADD' ? 'BALANCE_CHECK_ERROR' : 'Không thể lấy số dư tài khoản'
        };
      }

      const currentBalance = balanceResult.balance;

      // For remove operations, check sufficient balance
      if (operation === 'REMOVE') {
        if (currentBalance === null) {
          return {
            success: false,
            error: 'Người dùng không tồn tại'
          };
        }

        if (currentBalance < amount) {
          logger.warn('Insufficient balance for remove operation', {
            transactionId,
            adminId,
            targetUserId,
            amount,
            currentBalance,
            operation,
            module: 'AdminService',
            function: 'executeManagementOperation'
          });

          return {
            success: false,
            error: 'Người dùng không đủ xu để bớt'
          };
        }
      }

      const newBalance = operation === 'ADD' ? currentBalance + amount : currentBalance - amount;

      logger.info(`${operation} operation validated`, {
        transactionId,
        adminId,
        targetUserId,
        amount,
        operation,
        currentBalance,
        newBalance,
        module: 'AdminService',
        function: 'executeManagementOperation'
      });

      return {
        success: true,
        data: {
          currentBalance,
          newBalance,
          transactionId
        }
      };
    } catch (error) {
      logger.error(`Critical error during ${operation} validation`, error, {
        adminId,
        targetUserId,
        amount,
        operation,
        module: 'AdminService',
        function: 'executeManagementOperation',
        errorType: 'VALIDATION_ERROR'
      });

      return {
        success: false,
        error:
          operation === 'ADD'
            ? 'Lỗi hệ thống khi xử lý yêu cầu'
            : 'Lỗi hệ thống khi kiểm tra yêu cầu'
      };
    }
  }

  /**
   * Validate admin operation (for UI confirmation)
   * @param {string} adminId - Admin performing the operation
   * @param {string} targetUserId - Target user to modify coins for
   * @param {number} amount - Amount of coins to modify
   * @param {'ADD'|'REMOVE'} operation - Operation type
   * @returns {Promise<{success: boolean, data?: object, error?: string}>}
   */
  async validateManagementOperation(adminId, targetUserId, amount, operation) {
    // For validation, we just call executeManagementOperation since it does validation
    return await this.executeManagementOperation(adminId, targetUserId, amount, operation);
  }

  /**
   * Add coins to user (for giftcode redemption)
   * @param {string} userId - User to add coins to
   * @param {number} amount - Amount of coins to add
   * @param {string} reason - Reason for adding coins
   * @returns {Promise<{success: boolean, newBalance?: number, error?: string}>}
   */
  async addCoinsToUser(userId, amount, reason = 'giftcode') {
    try {
      // Use management operation for consistency
      const operation = await this.confirmManagementOperation(
        'SYSTEM', // adminId
        userId,
        amount,
        'ADD'
      );

      if (!operation.success) {
        return { success: false, error: operation.error };
      }

      return {
        success: true,
        newBalance: operation.data.newBalance
      };
    } catch (error) {
      logger.error('Error adding coins to user', error, {
        module: 'ManagementService',
        function: 'addCoinsToUser',
        userId,
        amount,
        reason
      });
      return { success: false, error: 'DATABASE_ERROR' };
    }
  }

  /**
   * Confirm and execute the admin operation
   * @param {string} adminId - Admin performing the operation
   * @param {string} targetUserId - Target user to modify coins for
   * @param {number} amount - Amount of coins to modify
   * @param {'ADD'|'REMOVE'} operation - Operation type
   * @returns {Promise<{success: boolean, data?: object, error?: string}>}
   */
  async confirmManagementOperation(adminId, targetUserId, amount, operation) {
    try {
      const transactionId =
        operation === 'ADD'
          ? generateAddTransactionId(adminId, targetUserId, amount)
          : generateRemoveTransactionId(adminId, targetUserId, amount);

      const operationType = operation === 'ADD' ? 'admin_add' : 'admin_remove';
      const modifyAmount = operation === 'ADD' ? amount : -amount;

      logger.info(`Confirming ${operation.toLowerCase()} operation`, {
        transactionId,
        adminId,
        targetUserId,
        amount,
        operation,
        module: 'AdminService',
        function: 'confirmManagementOperation'
      });

      // Execute the operation
      const result = await managementRepository.modifyCoins(
        targetUserId,
        modifyAmount,
        operationType,
        adminId,
        transactionId
      );

      if (!result.success) {
        logger.error(`${operation} operation failed`, {
          transactionId,
          adminId,
          targetUserId,
          amount,
          operation,
          error: result.error,
          module: 'AdminService',
          function: 'confirmManagementOperation',
          errorType: `${operation}_EXECUTION_ERROR`
        });

        return {
          success: false,
          error: result.error || `Không thể thực hiện giao dịch ${operation.toLowerCase()}`
        };
      }

      logger.info(`${operation} operation completed successfully`, {
        transactionId,
        adminId,
        targetUserId,
        amount,
        operation,
        newBalance: result.data.newBalance,
        module: 'AdminService',
        function: 'confirmManagementOperation'
      });

      return {
        success: true,
        data: {
          transactionId,
          newBalance: result.data.newBalance
        }
      };
    } catch (error) {
      logger.error(`Critical error during ${operation} confirmation`, error, {
        adminId,
        targetUserId,
        amount,
        operation,
        module: 'AdminService',
        function: 'confirmManagementOperation',
        errorType: 'CONFIRMATION_ERROR'
      });

      return {
        success: false,
        error: `Lỗi hệ thống khi hoàn tất giao dịch ${operation.toLowerCase()}`
      };
    }
  }
}

export const managementService = new ManagementService();
