/**
 * Transfer Service - Business logic layer for coin transfers
 * Handles transfer validation, fee calculation, and business rules
 */

import { transferRepository } from './TransferRepository.js';
import { getVietnamDate } from './utils.js';
import { TRANSFER_CONFIG } from './config.js';
import { COIN_CONFIG } from '../../utils/config.js';
import { logger } from '../../../../utils/logger.js';

class TransferService {
  /**
   * Execute coin transfer between users
   * @param {string} fromUserId - Sender user ID
   * @param {string} toUserId - Receiver user ID
   * @param {number} amount - Amount to transfer
   * @returns {Promise<{success: boolean, data?: object, error?: string}>}
   */
  async executeTransfer(fromUserId, toUserId, amount) {
    try {
      logger.info('TransferService: Executing transfer', {
        fromUserId,
        toUserId,
        amount
      });

      // Validate basic transfer requirements
      const validation = await this.validateTransfer(fromUserId, toUserId, amount);
      if (!validation.success) {
        return validation;
      }

      // Get VIP information for fee calculation
      const vipResult = await transferRepository.getUserVipInfo(fromUserId);
      if (!vipResult.success) {
        return { success: false, error: 'VIP_INFO_ERROR' };
      }

      const vipLevel = vipResult.vipLevel;

      // Create vipData object from repository result
      const vipData = {
        dailyTransferLimit: vipResult.dailyTransferLimit,
        transferFee: vipResult.transferFee,
        level: vipLevel
      };

      // Calculate transfer fee
      const transferFee = Math.round(amount * vipData.transferFee);
      const totalAmount = amount + transferFee;

      // Check daily transfer limit
      const today = getVietnamDate();
      const dailyStats = await transferRepository.getUserTransferStats(fromUserId, today);

      if (dailyStats.dailyTransferAmount + amount > vipData.dailyTransferLimit) {
        const remainingLimit = vipData.dailyTransferLimit - dailyStats.dailyTransferAmount;
        return {
          success: false,
          error: 'DAILY_LIMIT_EXCEEDED',
          data: {
            dailyLimit: vipData.dailyTransferLimit,
            remainingLimit,
            requestedAmount: amount
          }
        };
      }

      // Execute the transfer
      const transferResult = await transferRepository.transferCoins(fromUserId, toUserId, amount);

      if (!transferResult.success) {
        return transferResult;
      }

      // Burn transfer fee if applicable
      if (transferFee > 0) {
        const feeResult = await transferRepository.burnCoins(fromUserId, transferFee);
        if (!feeResult.success) {
          logger.warn('TransferService: Failed to burn transfer fee', {
            fromUserId,
            transferFee
          });
          // Continue anyway as transfer was successful
        }
      }

      // Update daily transfer amount
      const updateResult = await transferRepository.updateDailyTransferAmount(
        fromUserId,
        amount,
        today
      );

      if (!updateResult.success) {
        logger.warn('TransferService: Failed to update daily transfer amount', {
          fromUserId,
          amount
        });
      }

      logger.info('TransferService: Transfer completed successfully', {
        fromUserId,
        toUserId,
        amount,
        transferFee,
        transactionId: transferResult.data?.transactionId
      });

      // Get current balance after transfer
      const currentBalanceResult = await transferRepository.getUserBalance(fromUserId);
      const currentBalance = currentBalanceResult.success ? currentBalanceResult.balance : 0;

      return {
        success: true,
        data: {
          transactionId: transferResult.data?.transactionId,
          amount,
          transferFee,
          feePercentage: vipData.transferFee,
          totalAmount,
          vipLevel,
          remainingDailyLimit:
            vipData.dailyTransferLimit - (dailyStats.dailyTransferAmount + amount),
          currentBalance: currentBalance
        }
      };
    } catch (error) {
      logger.error('TransferService: Error executing transfer', error, {
        fromUserId,
        toUserId,
        amount
      });
      return {
        success: false,
        error: 'TRANSFER_EXECUTION_ERROR'
      };
    }
  }

  /**
   * Validate transfer requirements
   * @param {string} fromUserId - Sender user ID
   * @param {string} toUserId - Receiver user ID
   * @param {number} amount - Amount to transfer
   * @returns {Promise<{success: boolean, error?: string}>}
   */
  async validateTransfer(fromUserId, toUserId, amount) {
    // Validate amount
    if (!amount || amount <= 0) {
      return { success: false, error: 'INVALID_AMOUNT' };
    }

    const minAmount = TRANSFER_CONFIG.MIN_TRANSFER_AMOUNT || COIN_CONFIG.MIN_TRANSFER_AMOUNT || 10;
    if (amount < minAmount) {
      return {
        success: false,
        error: 'MINIMUM_AMOUNT',
        data: { minAmount }
      };
    }

    // Check self-transfer
    if (fromUserId === toUserId) {
      return { success: false, error: 'SELF_TRANSFER' };
    }

    // Check sender balance
    const balanceResult = await transferRepository.getUserBalance(fromUserId);
    if (!balanceResult.success) {
      return { success: false, error: 'BALANCE_CHECK_ERROR' };
    }

    // Get VIP info for fee calculation
    const vipResult = await transferRepository.getUserVipInfo(fromUserId);
    if (!vipResult.success) {
      return { success: false, error: 'VIP_INFO_ERROR' };
    }

    const transferFee = Math.round(amount * vipResult.transferFee);
    const totalRequired = amount + transferFee;

    if (balanceResult.balance < totalRequired) {
      return {
        success: false,
        error: 'INSUFFICIENT_BALANCE',
        data: {
          balance: balanceResult.balance,
          required: totalRequired,
          transferFee
        }
      };
    }

    // Check receiver has account (has some balance)
    const receiverBalance = await transferRepository.getUserBalance(toUserId);
    if (!receiverBalance.success) {
      return { success: false, error: 'RECEIVER_CHECK_ERROR' };
    }

    if (receiverBalance.balance === 0) {
      return { success: false, error: 'RECEIVER_NO_ACCOUNT' };
    }

    return { success: true };
  }

  /**
   * Get transfer fee information for a user
   * @param {string} userId - User ID
   * @param {number} amount - Transfer amount
   * @returns {Promise<{success: boolean, fee: number, total: number, vipLevel: number, error?: string}>}
   */
  async getTransferFeeInfo(userId, amount) {
    try {
      const vipResult = await transferRepository.getUserVipInfo(userId);
      if (!vipResult.success) {
        return { success: false, error: 'VIP_INFO_ERROR' };
      }

      const fee = Math.round(amount * vipResult.transferFee);
      const total = amount + fee;

      return {
        success: true,
        fee,
        total,
        vipLevel: vipResult.vipLevel,
        feePercentage: vipResult.transferFee
      };
    } catch (error) {
      logger.error('TransferService: Error getting transfer fee info', error, {
        userId,
        amount
      });
      return {
        success: false,
        error: 'FEE_CALCULATION_ERROR'
      };
    }
  }

  /**
   * Get user's transfer statistics
   * @param {string} userId - User ID
   * @returns {Promise<{success: boolean, dailyTransferAmount: number, dailyLimit: number, remainingLimit: number, error?: string}>}
   */
  async getUserTransferStats(userId) {
    try {
      const today = getVietnamDate();

      const [vipResult, statsResult] = await Promise.all([
        transferRepository.getUserVipInfo(userId),
        transferRepository.getUserTransferStats(userId, today)
      ]);

      if (!vipResult.success || !statsResult.success) {
        return { success: false, error: 'STATS_ERROR' };
      }

      const dailyLimit = vipResult.dailyTransferLimit || 0;
      const dailyTransferAmount = statsResult.dailyTransferAmount || 0;
      const remainingLimit = Math.max(0, dailyLimit - dailyTransferAmount);

      return {
        success: true,
        dailyTransferAmount,
        dailyLimit,
        remainingLimit,
        vipLevel: vipResult.vipLevel
      };
    } catch (error) {
      logger.error('TransferService: Error getting user transfer stats', error, {
        userId
      });
      return {
        success: false,
        error: 'STATS_ERROR'
      };
    }
  }

  async getUserBalance(userId) {
    return await transferRepository.getUserBalance(userId);
  }
}

export const transferService = new TransferService();
