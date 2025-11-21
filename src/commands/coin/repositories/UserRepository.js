import { User } from '../../../database/models/User.js';
import { logger } from '../../../utils/logger.js';

/**
 * UserRepository - Data access layer for User model
 * Singleton pattern
 *
 * Responsibilities:
 * - All database operations for User
 * - Coin balance CRUD
 * - Leaderboard queries
 */
class UserRepository {
  /**
   * Find user by userId
   * @param {string} userId - Discord user ID
   * @returns {Promise<Object|null>}
   */
  async findByUserId(userId) {
    try {
      const user = await User.findOne({ userId }).lean();
      return user;
    } catch (error) {
      logger.error(`[UserRepository] Error finding user ${userId}`, error, {
        module: 'UserRepository',
        function: 'findByUserId',
        userId
      });
      return null;
    }
  }

  /**
   * Get user coin balance
   * @param {string} userId - Discord user ID
   * @returns {Promise<number>}
   */
  async getUserBalance(userId) {
    try {
      const user = await User.findOne({ userId }, 'coins').lean();
      return user?.coins || 0;
    } catch (error) {
      logger.error('[UserRepository] Error getting balance', error, {
        module: 'UserRepository',
        function: 'getUserBalance',
        userId
      });
      return 0;
    }
  }

  /**
   * Add coins to user
   * @param {string} userId - Discord user ID
   * @param {number} amount - Amount to add
   * @returns {Promise<{success: boolean, newBalance?: number, error?: string}>}
   */
  async addCoins(userId, amount) {
    try {
      const result = await User.findOneAndUpdate(
        { userId },
        { $inc: { coins: amount } },
        { upsert: true, new: true }
      );

      return { success: true, newBalance: result.coins };
    } catch (error) {
      logger.error('[UserRepository] Error adding coins', error, {
        module: 'UserRepository',
        function: 'addCoins',
        userId
      });
      return { success: false, error: 'DATABASE_ERROR' };
    }
  }

  /**
   * Remove coins from user
   * @param {string} userId - Discord user ID
   * @param {number} amount - Amount to remove
   * @returns {Promise<{success: boolean, newBalance?: number, error?: string}>}
   */
  async removeCoins(userId, amount) {
    try {
      const result = await User.findOneAndUpdate(
        { userId },
        { $inc: { coins: -amount } },
        { new: true }
      );

      if (!result) {
        return { success: false, error: 'USER_NOT_FOUND' };
      }

      return { success: true, newBalance: result.coins };
    } catch (error) {
      logger.error('[UserRepository] Error removing coins', error, {
        module: 'UserRepository',
        function: 'removeCoins',
        userId
      });
      return { success: false, error: 'DATABASE_ERROR' };
    }
  }

  /**
   * Atomically update coins (add or subtract)
   * More efficient than separate remove/add operations
   * @param {string} userId - Discord user ID
   * @param {number} amount - Amount to change (positive to add, negative to subtract)
   * @param {number} requiredBalance - Required balance before update (for validation when deducting)
   * @returns {Promise<{success: boolean, newBalance?: number, error?: string}>}
   */
  async updateCoinsAtomic(userId, amount, requiredBalance = 0) {
    try {
      // For negative amounts (deducting), ensure user has sufficient balance
      if (amount < 0 && requiredBalance > 0) {
        const result = await User.findOneAndUpdate(
          { userId, coins: { $gte: requiredBalance } },
          { $inc: { coins: amount } },
          { new: true }
        );

        if (!result) {
          return { success: false, error: 'INSUFFICIENT_BALANCE' };
        }

        return { success: true, newBalance: result.coins };
      }

      // For positive amounts or no balance requirement, simple update
      const result = await User.findOneAndUpdate(
        { userId },
        { $inc: { coins: amount } },
        { upsert: amount >= 0, new: true }
      );

      if (!result && amount < 0) {
        return { success: false, error: 'USER_NOT_FOUND' };
      }

      return { success: true, newBalance: result.coins };
    } catch (error) {
      logger.error('[UserRepository] Error updating coins atomically', error, {
        module: 'UserRepository',
        function: 'updateCoinsAtomic',
        userId
      });
      return { success: false, error: 'DATABASE_ERROR' };
    }
  }

  /**
   * Update user cooldown timestamp
   * @param {string} userId - Discord user ID
   * @param {Date} timestamp - Cooldown timestamp
   * @returns {Promise<{success: boolean, error?: string}>}
   */
  async updateCooldown(userId, timestamp) {
    try {
      await User.findOneAndUpdate(
        { userId },
        { $set: { lastCoinAwardAt: timestamp } },
        { new: true }
      );

      return { success: true };
    } catch (error) {
      logger.error('[UserRepository] Error updating cooldown', error, {
        module: 'UserRepository',
        function: 'updateCooldown',
        userId
      });
      return { success: false, error: 'DATABASE_ERROR' };
    }
  }

  /**
   * Get user rank by coins
   * @param {string} userId - Discord user ID
   * @returns {Promise<number|null>}
   */
  async getUserRank(userId) {
    try {
      const user = await User.findOne({ userId }, 'coins').lean();
      if (!user || user.coins <= 0) return null;

      // Count users with more coins
      const usersWithMoreCoins = await User.countDocuments({
        coins: { $gt: user.coins }
      });

      return usersWithMoreCoins + 1;
    } catch (error) {
      logger.error('[UserRepository] Error getting user rank', error, {
        module: 'UserRepository',
        function: 'getUserRank',
        userId
      });
      return null;
    }
  }

  /**
   * Get leaderboard with pagination
   * @param {number} page - Page number (1-based)
   * @param {number} limit - Items per page
   * @returns {Promise<{users: Array, totalUsers: number, totalPages: number}>}
   */
  async getLeaderboard(page = 1, limit = 10) {
    try {
      // Validate
      if (page < 1) page = 1;
      if (limit < 1) limit = 10;

      const skip = (page - 1) * limit;

      // Query with pagination
      const users = await User.find({ coins: { $gt: 0 } })
        .sort({ coins: -1 })
        .skip(skip)
        .limit(limit)
        .lean();

      // Count total
      const totalUsers = await User.countDocuments({ coins: { $gt: 0 } });
      const totalPages = Math.ceil(totalUsers / limit);

      return {
        users,
        totalUsers,
        totalPages
      };
    } catch (error) {
      logger.error('[UserRepository] Error getting leaderboard', error, {
        module: 'UserRepository',
        function: 'getLeaderboard'
      });
      return { users: [], totalUsers: 0, totalPages: 0 };
    }
  }

  /**
   * Get VIP leaderboard with pagination
   * @param {number} page - Page number (1-based)
   * @param {number} limit - Items per page
   * @returns {Promise<{users: Array, totalUsers: number, totalPages: number}>}
   */
  async getVipLeaderboard(page = 1, limit = 10) {
    try {
      // Validate
      if (page < 1) page = 1;
      if (limit < 1) limit = 10;

      const skip = (page - 1) * limit;

      // Query with pagination - sort by vipLevel desc, then coins desc
      const users = await User.find({ vipLevel: { $gt: 0 } })
        .sort({ vipLevel: -1, coins: -1 })
        .skip(skip)
        .limit(limit)
        .lean();

      // Count total
      const totalUsers = await User.countDocuments({ vipLevel: { $gt: 0 } });
      const totalPages = Math.ceil(totalUsers / limit);

      return {
        users,
        totalUsers,
        totalPages
      };
    } catch (error) {
      logger.error('[UserRepository] Error getting VIP leaderboard', error, {
        module: 'UserRepository',
        function: 'getVipLeaderboard'
      });
      return { users: [], totalUsers: 0, totalPages: 0 };
    }
  }

  /**
   * Get user lastCoinAwardAt timestamp
   * @param {string} userId - Discord user ID
   * @returns {Promise<Date|null>}
   */
  async getLastCoinAwardAt(userId) {
    try {
      const user = await User.findOne({ userId }, 'lastCoinAwardAt').lean();
      return user?.lastCoinAwardAt || null;
    } catch (error) {
      logger.error('[UserRepository] Error getting lastCoinAwardAt', error, {
        module: 'UserRepository',
        function: 'getLastCoinAwardAt',
        userId
      });
      return null;
    }
  }
}

export const userRepository = new UserRepository();
