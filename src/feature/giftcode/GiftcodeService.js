import { giftcodeRepository } from './GiftcodeRepository.js';
import { User } from '../../database/models/User.js';
import { CoinTransaction } from '../../database/models/CoinTransaction.js';
import { logger } from '../../shared/utils/logger.js';

/**
 * GiftcodeService - Core giftcode operations
 * Singleton pattern
 */
class GiftcodeService {
  /**
   * Create new giftcode (admin only)
   * @param {string} code - Giftcode code
   * @param {number} maxUses - Maximum number of uses
   * @param {number} coinAmount - Coin amount per use
   * @param {string} createdBy - Creator user ID
   * @returns {Promise<{success: boolean, giftcode?: Object, error?: string}>}
   */
  async createGiftcode(code, maxUses, coinAmount, createdBy) {
    try {
      // Validate inputs
      if (!code || typeof code !== 'string') {
        return { success: false, error: 'INVALID_CODE' };
      }

      if (!maxUses || maxUses < 1 || maxUses > 10000) {
        return { success: false, error: 'INVALID_MAX_USES' };
      }

      if (!coinAmount || coinAmount < 1 || coinAmount > 1000000) {
        return { success: false, error: 'INVALID_COIN_AMOUNT' };
      }

      // Create giftcode
      const result = await giftcodeRepository.create({
        code: code.toUpperCase(),
        maxUses,
        coinAmount,
        createdBy
      });

      if (!result.success) {
        return result;
      }

      logger.info(`Tạo giftcode ${code.toUpperCase()}: ${coinAmount} coin, ${maxUses} lần sử dụng`, {
        module: 'GiftcodeService',
        function: 'createGiftcode',
        code: code.toUpperCase(),
        coinAmount,
        maxUses,
        createdBy
      });

      return {
        success: true,
        giftcode: {
          code: result.giftcode.code,
          maxUses: result.giftcode.maxUses,
          coinAmount: result.giftcode.coinAmount,
          usedCount: 0,
          remainingUses: result.giftcode.maxUses
        }
      };
    } catch (error) {
      logger.error('[GiftcodeService] Error creating giftcode', error, {
        module: 'GiftcodeService',
        function: 'createGiftcode',
        createdBy
      });
      return { success: false, error: 'DATABASE_ERROR' };
    }
  }

  /**
   * Use giftcode to get coins
   * @param {string} code - Giftcode code
   * @param {string} userId - User ID using the giftcode
   * @returns {Promise<{success: boolean, data?: Object, error?: string}>}
   */
  async useGiftcode(code, userId) {
    try {
      // Validate code format
      if (!code || typeof code !== 'string') {
        return { success: false, error: 'INVALID_CODE' };
      }

      // Check if user already used this giftcode
      const hasUsed = await giftcodeRepository.hasUserUsedGiftcode(code, userId);
      if (hasUsed) {
        return { success: false, error: 'ALREADY_USED' };
      }

      // Try to use giftcode
      const useResult = await giftcodeRepository.useGiftcode(code, userId);
      if (!useResult.success) {
        return useResult;
      }

      const giftcode = useResult.giftcode;
      const finalAmount = giftcode.coinAmount; // Giftcode không áp dụng multiplier

      // Award coins to user
      const coinResult = await User.findOneAndUpdate(
        { userId },
        { $inc: { coins: finalAmount } },
        { upsert: true, new: true }
      );
      if (!coinResult) {
        // Rollback giftcode usage if coin award failed
        logger.error('Failed to award coins, giftcode usage should be rolled back', null, {
          module: 'GiftcodeService',
          function: 'useGiftcode',
          userId,
          code
        });
        return { success: false, error: 'COIN_AWARD_FAILED' };
      }

      // Create transaction record
      await CoinTransaction.create({
        toUserId: userId,
        amount: finalAmount,
        type: 'giftcode',
        description: `Giftcode: ${code}`,
        timestamp: new Date()
      });

      // Get usage stats
      const usageStats = await giftcodeRepository.getUsageStats(code);

      logger.info(`${userId} sử dụng giftcode ${code}: nhận ${finalAmount} coin`, {
        module: 'GiftcodeService',
        function: 'useGiftcode',
        userId,
        code,
        coinAmount: finalAmount,
        remainingUses: usageStats?.remaining || 0
      });

      return {
        success: true,
        data: {
          code: giftcode.code,
          coinAmount: finalAmount,
          newBalance: coinResult.coins,
          remainingUses: usageStats?.remaining || 0,
          isExhausted: (usageStats?.remaining || 0) <= 0
        }
      };
    } catch (error) {
      logger.error('[GiftcodeService] Error using giftcode', error, {
        module: 'GiftcodeService',
        function: 'useGiftcode',
        userId,
        code
      });
      return { success: false, error: 'DATABASE_ERROR' };
    }
  }

  /**
   * Get giftcode info (without using it)
   * @param {string} code - Giftcode code
   * @returns {Promise<{success: boolean, data?: Object, error?: string}>}
   */
  async getGiftcodeInfo(code) {
    try {
      if (!code || typeof code !== 'string') {
        return { success: false, error: 'INVALID_CODE' };
      }

      const giftcode = await giftcodeRepository.findByCode(code);
      if (!giftcode) {
        return { success: false, error: 'GIFTCODE_NOT_FOUND' };
      }

      const usageStats = await giftcodeRepository.getUsageStats(code);

      return {
        success: true,
        data: {
          code: giftcode.code,
          coinAmount: giftcode.coinAmount,
          maxUses: giftcode.maxUses,
          usedCount: usageStats?.used || 0,
          remainingUses: usageStats?.remaining || 0,
          isExhausted: (usageStats?.remaining || 0) <= 0
        }
      };
    } catch (error) {
      logger.error('[GiftcodeService] Error getting giftcode info', error, {
        module: 'GiftcodeService',
        function: 'getGiftcodeInfo',
        code
      });
      return { success: false, error: 'DATABASE_ERROR' };
    }
  }

  /**
   * Get all active giftcodes created by user
   * @param {string} createdBy - Creator user ID
   * @returns {Promise<Array>}
   */
  async getActiveGiftcodesByCreator(createdBy) {
    try {
      const giftcodes = await giftcodeRepository.getActiveGiftcodesByCreator(createdBy);

      return giftcodes.map(giftcode => ({
        code: giftcode.code,
        maxUses: giftcode.maxUses,
        coinAmount: giftcode.coinAmount,
        usedCount: giftcode.usedBy?.length || 0,
        remainingUses: Math.max(0, giftcode.maxUses - (giftcode.usedBy?.length || 0)),
        createdAt: giftcode.createdAt
      }));
    } catch (error) {
      logger.error('[GiftcodeService] Error getting giftcodes by creator', error, {
        module: 'GiftcodeService',
        function: 'getGiftcodesByCreator',
        createdBy
      });
      return [];
    }
  }

  /**
   * Deactivate giftcode
   * @param {string} code - Giftcode code
   * @param {string} requesterId - User requesting deactivation
   * @returns {Promise<{success: boolean, error?: string}>}
   */
  async deactivateGiftcode(code, requesterId) {
    try {
      // Find giftcode to check ownership
      const giftcode = await giftcodeRepository.findByCode(code);
      if (!giftcode) {
        return { success: false, error: 'GIFTCODE_NOT_FOUND' };
      }

      // Check if requester is the creator (or admin - can add later)
      if (giftcode.createdBy !== requesterId) {
        return { success: false, error: 'NOT_AUTHORIZED' };
      }

      const result = await giftcodeRepository.deactivateGiftcode(code);

      if (result.success) {
        logger.info(`Giftcode ${code} đã được tạm dừng bởi ${requesterId}`, {
          module: 'GiftcodeService',
          function: 'deactivateGiftcode',
          code,
          requesterId
        });
      }

      return result;
    } catch (error) {
      logger.error('[GiftcodeService] Error deactivating giftcode', error, {
        module: 'GiftcodeService',
        function: 'deactivateGiftcode',
        code,
        requesterId
      });
      return { success: false, error: 'DATABASE_ERROR' };
    }
  }

  /**
   * Pause (deactivate) giftcode - alias for deactivateGiftcode for clarity
   * @param {string} code - Giftcode code
   * @param {string} requesterId - User requesting pause
   * @returns {Promise<{success: boolean, error?: string}>}
   */
  async pauseGiftcode(code, requesterId) {
    return this.deactivateGiftcode(code, requesterId);
  }

  /**
   * Get filtered and paginated giftcode list
   * @param {Object} filters - Filter options
   * @param {string} filters.status - 'all', 'active', 'inactive'
   * @param {string} filters.usage - 'all', 'exhausted', 'available'
   * @param {string} filters.createdBy - Creator user ID (optional)
   * @param {number} page - Page number (1-based)
   * @param {number} limit - Items per page
   * @returns {Promise<{giftcodes: Array, total: number, totalPages: number, currentPage: number}>}
   */
  async getFilteredList(filters = {}, page = 1, limit = 10) {
    try {
      return await giftcodeRepository.getFilteredList(filters, page, limit);
    } catch (error) {
      logger.error('[GiftcodeService] Error getting filtered giftcode list', error, {
        module: 'GiftcodeService',
        function: 'getFilteredList'
      });
      return {
        giftcodes: [],
        total: 0,
        totalPages: 0,
        currentPage: page
      };
    }
  }
}


export const giftcodeService = new GiftcodeService();
