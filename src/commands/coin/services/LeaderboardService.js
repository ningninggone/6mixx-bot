import { userRepository } from '../repositories/index.js';
import { COIN_CONFIG } from '../utils/config.js';
import { logger } from '../../../utils/logger.js';

/**
 * LeaderboardService - Leaderboard operations
 * Singleton pattern
 */
class LeaderboardService {
  /**
   * Get leaderboard with pagination
   * @param {number} page - Page number (1-based)
   * @param {number} limit - Items per page
   * @returns {Promise<{success: boolean, data?: Object, error?: string}>}
   */
  async getLeaderboard(page = 1, limit = COIN_CONFIG.LEADERBOARD_PAGE_SIZE) {
    try {
      const result = await userRepository.getLeaderboard(page, limit);

      // Limit max pages
      const maxPages = Math.min(result.totalPages, COIN_CONFIG.MAX_LEADERBOARD_PAGES);

      // Process users with ranks and display strings
      const processedUsers = [];
      const skip = (page - 1) * limit;

      for (const [index, user] of result.users.entries()) {
        const rank = skip + index + 1;
        const username = `<@${user.userId}>`;

        processedUsers.push({
          rank,
          userId: user.userId,
          username,
          coins: user.coins
        });
      }

      return {
        success: true,
        data: {
          users: processedUsers,
          totalPages: maxPages,
          totalUsers: result.totalUsers,
          currentPage: Math.min(page, maxPages)
        }
      };
    } catch (error) {
      logger.error('[LeaderboardService] Error getting leaderboard', error, {
        module: 'LeaderboardService',
        function: 'getLeaderboard'
      });
      return { success: false, error: 'LEADERBOARD_FETCH_FAILED' };
    }
  }

  /**
   * Get total pages for leaderboard
   * @param {number} limit - Items per page
   * @returns {Promise<number>}
   */
  async getTotalPages(limit = COIN_CONFIG.LEADERBOARD_PAGE_SIZE) {
    try {
      const result = await userRepository.getLeaderboard(1, limit);
      return Math.min(result.totalPages, COIN_CONFIG.MAX_LEADERBOARD_PAGES);
    } catch (error) {
      logger.error('[LeaderboardService] Error getting total pages', error, {
        module: 'LeaderboardService',
        function: 'getTotalPages'
      });
      return 1;
    }
  }

  /**
   * Get VIP leaderboard with pagination
   * @param {number} page - Page number (1-based)
   * @param {number} limit - Items per page
   * @returns {Promise<{success: boolean, data?: Object, error?: string}>}
   */
  async getVipLeaderboard(page = 1, limit = COIN_CONFIG.LEADERBOARD_PAGE_SIZE) {
    try {
      const result = await userRepository.getVipLeaderboard(page, limit);

      // Limit max pages
      const maxPages = Math.min(result.totalPages, COIN_CONFIG.MAX_LEADERBOARD_PAGES);

      // Process users with ranks and display strings
      const processedUsers = [];
      const skip = (page - 1) * limit;

      for (const [index, user] of result.users.entries()) {
        const rank = skip + index + 1;
        const username = `<@${user.userId}>`;

        processedUsers.push({
          rank,
          userId: user.userId,
          username,
          vipLevel: user.vipLevel,
          coins: user.coins
        });
      }

      return {
        success: true,
        data: {
          users: processedUsers,
          totalPages: maxPages,
          totalUsers: result.totalUsers,
          currentPage: Math.min(page, maxPages)
        }
      };
    } catch (error) {
      logger.error('[LeaderboardService] Error getting VIP leaderboard', error, {
        module: 'LeaderboardService',
        function: 'getVipLeaderboard'
      });
      return { success: false, error: 'VIP_LEADERBOARD_FETCH_FAILED' };
    }
  }

  /**
   * Get total pages for VIP leaderboard
   * @param {number} limit - Items per page
   * @returns {Promise<number>}
   */
  async getVipTotalPages(limit = COIN_CONFIG.LEADERBOARD_PAGE_SIZE) {
    try {
      const result = await userRepository.getVipLeaderboard(1, limit);
      return Math.min(result.totalPages, COIN_CONFIG.MAX_LEADERBOARD_PAGES);
    } catch (error) {
      logger.error('[LeaderboardService] Error getting VIP total pages', error, {
        module: 'LeaderboardService',
        function: 'getVipTotalPages'
      });
      return 1;
    }
  }

  /**
   * Get user rank
   * @param {string} userId - Discord user ID
   * @returns {Promise<{success: boolean, rank?: number, error?: string}>}
   */
  async getUserRank(userId) {
    try {
      const rank = await userRepository.getUserRank(userId);

      if (rank === null) {
        return { success: false, error: 'USER_NOT_RANKED' };
      }

      return { success: true, rank };
    } catch (error) {
      logger.error('[LeaderboardService] Error getting user rank', error, {
        module: 'LeaderboardService',
        function: 'getUserRank',
        userId
      });
      return { success: false, error: 'RANK_FETCH_FAILED' };
    }
  }
}

export const leaderboardService = new LeaderboardService();
