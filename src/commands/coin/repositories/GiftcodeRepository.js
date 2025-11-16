import { Giftcode } from '../../../database/models/Giftcode.js';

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
      console.error(`[GiftcodeRepository] Error finding giftcode ${code}:`, error);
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
      console.error('[GiftcodeRepository] Error creating giftcode:', error);

      if (error.code === 11000) {
        // Duplicate key error
        return { success: false, error: 'CODE_EXISTS' };
      }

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
      console.error('[GiftcodeRepository] Error using giftcode:', error);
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
      console.error('[GiftcodeRepository] Error checking user usage:', error);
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
      console.error('[GiftcodeRepository] Error getting usage stats:', error);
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
      console.error('[GiftcodeRepository] Error deactivating giftcode:', error);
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
      console.error('[GiftcodeRepository] Error getting giftcodes by creator:', error);
      return [];
    }
  }
}

export const giftcodeRepository = new GiftcodeRepository();
