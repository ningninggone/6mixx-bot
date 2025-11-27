import { Giftcode } from '../../database/models/Giftcode.js';
import { logger } from '../../shared/utils/logger.js';

/**
 * GiftcodeRepository - Data access layer for Giftcode model
 * Singleton pattern
 *
 * Responsibilities:
 * - All database operations for Giftcode
 * - Giftcode CRUD operations
 * - Usage tracking
 */
class GiftcodeRepository {
  /**
   * Find giftcode by code
   * @param {string} code - Giftcode code
   * @returns {Promise<Object|null>}
   */
  async findByCode(code) {
    try {
      const giftcode = await Giftcode.findOne({
        code: code.toUpperCase(),
        isActive: true
      }).lean();
      return giftcode;
    } catch (error) {
      logger.error(`[GiftcodeRepository] Error finding giftcode ${code}`, error, {
        module: 'GiftcodeRepository',
        function: 'findByCode',
        code
      });
      return null;
    }
  }

  /**
   * Create new giftcode
   * @param {Object} giftcodeData - Giftcode data
   * @param {string} giftcodeData.code - Giftcode code
   * @param {number} giftcodeData.maxUses - Maximum uses
   * @param {number} giftcodeData.coinAmount - Coin amount per use
   * @param {string} giftcodeData.createdBy - Creator user ID
   * @returns {Promise<{success: boolean, giftcode?: Object, error?: string}>}
   */
  async create(giftcodeData) {
    try {
      const giftcode = new Giftcode({
        ...giftcodeData,
        code: giftcodeData.code.toUpperCase()
      });

      const savedGiftcode = await giftcode.save();
      return { success: true, giftcode: savedGiftcode };
    } catch (error) {
      // Handle duplicate key error (expected behavior)
      if (error.code === 11000) {
        return { success: false, error: 'CODE_EXISTS' };
      }

      // Log only unexpected errors
      logger.error('[GiftcodeRepository] Error creating giftcode', error, {
        module: 'GiftcodeRepository',
        function: 'createGiftcode'
      });

      return { success: false, error: 'DATABASE_ERROR' };
    }
  }

  /**
   * Use giftcode (add user to usedBy array)
   * @param {string} code - Giftcode code
   * @param {string} userId - User ID using the giftcode
   * @returns {Promise<{success: boolean, giftcode?: Object, error?: string}>}
   */
  async useGiftcode(code, userId) {
    try {
      const giftcode = await Giftcode.findOneAndUpdate(
        {
          code: code.toUpperCase(),
          isActive: true,
          $expr: { $lt: [{ $size: '$usedBy' }, '$maxUses'] } // Check if not at max uses
        },
        {
          $push: {
            usedBy: {
              userId,
              usedAt: new Date()
            }
          }
        },
        { new: true }
      ).lean();

      if (!giftcode) {
        return { success: false, error: 'GIFTCODE_NOT_FOUND_OR_EXHAUSTED' };
      }

      return { success: true, giftcode };
    } catch (error) {
      logger.error('[GiftcodeRepository] Error using giftcode', error, {
        module: 'GiftcodeRepository',
        function: 'useGiftcode',
        code,
        userId
      });
      return { success: false, error: 'DATABASE_ERROR' };
    }
  }

  /**
   * Check if user has already used giftcode
   * @param {string} code - Giftcode code
   * @param {string} userId - User ID to check
   * @returns {Promise<boolean>}
   */
  async hasUserUsedGiftcode(code, userId) {
    try {
      const giftcode = await Giftcode.findOne({
        code: code.toUpperCase(),
        'usedBy.userId': userId
      }).lean();

      return !!giftcode;
    } catch (error) {
      logger.error('[GiftcodeRepository] Error checking user usage', error, {
        module: 'GiftcodeRepository',
        function: 'hasUserUsedGiftcode',
        code,
        userId
      });
      return false;
    }
  }

  /**
   * Get giftcode usage statistics
   * @param {string} code - Giftcode code
   * @returns {Promise<{used: number, maxUses: number, remaining: number}|null>}
   */
  async getUsageStats(code) {
    try {
      const giftcode = await Giftcode.findOne(
        {
          code: code.toUpperCase(),
          isActive: true
        },
        'usedBy maxUses'
      ).lean();

      if (!giftcode) return null;

      const used = giftcode.usedBy?.length || 0;
      const remaining = Math.max(0, giftcode.maxUses - used);

      return {
        used,
        maxUses: giftcode.maxUses,
        remaining
      };
    } catch (error) {
      logger.error('[GiftcodeRepository] Error getting usage stats', error, {
        module: 'GiftcodeRepository',
        function: 'getUsageStats',
        code
      });
      return null;
    }
  }

  /**
   * Deactivate giftcode
   * @param {string} code - Giftcode code
   * @returns {Promise<{success: boolean, error?: string}>}
   */
  async deactivateGiftcode(code) {
    try {
      const result = await Giftcode.findOneAndUpdate(
        { code: code.toUpperCase() },
        { $set: { isActive: false } },
        { new: true }
      );

      if (!result) {
        return { success: false, error: 'GIFTCODE_NOT_FOUND' };
      }

      return { success: true };
    } catch (error) {
      logger.error('[GiftcodeRepository] Error deactivating giftcode', error, {
        module: 'GiftcodeRepository',
        function: 'deactivateGiftcode',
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
      const giftcodes = await Giftcode.find({
        createdBy,
        isActive: true
      })
        .sort({ createdAt: -1 })
        .lean();

      return giftcodes;
    } catch (error) {
      logger.error('[GiftcodeRepository] Error getting giftcodes by creator', error, {
        module: 'GiftcodeRepository',
        function: 'getGiftcodesByCreator',
        createdBy
      });
      return [];
    }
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
      const query = {};
      const skip = (page - 1) * limit;

      // Status filter
      if (filters.status === 'active') {
        query.isActive = true;
      } else if (filters.status === 'inactive') {
        query.isActive = false;
      }
      // 'all' means no filter on isActive

      // Creator filter (if provided)
      if (filters.createdBy) {
        query.createdBy = filters.createdBy;
      }

      // Get total count first
      const total = await Giftcode.countDocuments(query);
      const totalPages = Math.ceil(total / limit);

      // Get giftcodes with pagination
      let giftcodes = await Giftcode.find(query)
        .populate('createdBy', 'username')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean();

      // Apply usage filter (since this requires aggregation)
      if (filters.usage && filters.usage !== 'all') {
        giftcodes = giftcodes.filter(giftcode => {
          const usedCount = giftcode.usedBy?.length || 0;
          const isExhausted = usedCount >= giftcode.maxUses;

          if (filters.usage === 'exhausted') {
            return isExhausted;
          } else if (filters.usage === 'available') {
            return !isExhausted;
          }
          return true;
        });
      }

      // Add computed fields
      giftcodes = giftcodes.map(giftcode => ({
        code: giftcode.code,
        maxUses: giftcode.maxUses,
        coinAmount: giftcode.coinAmount,
        usedCount: giftcode.usedBy?.length || 0,
        remainingUses: Math.max(0, giftcode.maxUses - (giftcode.usedBy?.length || 0)),
        isActive: giftcode.isActive,
        isExhausted: (giftcode.usedBy?.length || 0) >= giftcode.maxUses,
        createdAt: giftcode.createdAt,
        createdBy: giftcode.createdBy
      }));

      return {
        giftcodes,
        total,
        totalPages,
        currentPage: page
      };
    } catch (error) {
      logger.error('[GiftcodeRepository] Error getting filtered giftcode list', error, {
        module: 'GiftcodeRepository',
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

export const giftcodeRepository = new GiftcodeRepository();
