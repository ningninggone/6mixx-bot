/**
 * VIP Service
 * Business logic for VIP upgrade system
 */

import { vipRepository } from './VipRepository.js';
import { getVipLevelsForDisplay, getNextVipLevel } from '../../../database/data/vip.js';
import { getVipLevelByUserLevel } from '../../../shared/constants/vip.js';
import { logger } from '../../../shared/utils/logger.js';

/**
 * VIP Service class for business logic
 */
class VipService {
  /**
   * Get VIP upgrade information for user
   * @param {string} userId - User ID
   * @returns {Promise<{success: boolean, currentLevel?: number, availableUpgrades?: Array, error?: string}>}
   */
  async getVipUpgradeInfo(userId) {
    try {
      const userInfo = await vipRepository.getUserVipInfo(userId);
      if (!userInfo.success) {
        return userInfo;
      }

      const currentLevel = userInfo.vipLevel;
      const vipLevelsToShow = getVipLevelsForDisplay(currentLevel);

      return {
        success: true,
        currentLevel,
        availableUpgrades: vipLevelsToShow
      };
    } catch (error) {
      logger.error('Error getting VIP upgrade info', error, {
        userId,
        module: 'VipService',
        function: 'getVipUpgradeInfo'
      });

      return { success: false, error: 'SERVICE_ERROR' };
    }
  }

  /**
   * Validate VIP upgrade request
   * @param {string} userId - User ID
   * @param {number} targetLevel - Target VIP level
   * @returns {Promise<{success: boolean, targetVip?: Object, upgradeCost?: number, error?: string}>}
   */
  async validateVipUpgrade(userId, targetLevel) {
    try {
      // Get user info
      const userInfo = await vipRepository.getUserVipInfo(userId);
      if (!userInfo.success) {
        return userInfo;
      }

      const currentLevel = userInfo.vipLevel;
      const currentCoins = userInfo.coins;

      // Determine target VIP level
      let targetVip;
      if (targetLevel === null) {
        // Auto-upgrade to next level
        targetVip = getNextVipLevel(currentLevel);
      } else {
        // Validate specific target level
        targetVip = getVipLevelByUserLevel(targetLevel);
        // Check if target level is valid next level
        const nextVip = getNextVipLevel(currentLevel);
        if (!targetVip || !nextVip || targetVip.level !== nextVip.level) {
          return {
            success: false,
            error: 'INVALID_VIP_LEVEL'
          };
        }
      }

      if (!targetVip) {
        return {
          success: false,
          error: 'ALREADY_MAX_LEVEL'
        };
      }

      if (currentCoins < targetVip.costUpgrade) {
        return {
          success: false,
          error: 'INSUFFICIENT_COINS',
          cost: targetVip.costUpgrade,
          balance: currentCoins
        };
      }

      return {
        success: true,
        targetVip,
        upgradeCost: targetVip.costUpgrade,
        currentBalance: currentCoins
      };
    } catch (error) {
      logger.error('Error validating VIP upgrade', error, {
        userId,
        targetLevel,
        module: 'VipService',
        function: 'validateVipUpgrade'
      });

      return { success: false, error: 'VALIDATION_ERROR' };
    }
  }

  /**
   * Process VIP upgrade
   * @param {string} userId - User ID
   * @param {number} targetLevel - Target VIP level
   * @param {Guild} guild - Discord guild object for role management
   * @returns {Promise<{success: boolean, newLevel?: number, cost?: number, newBalance?: number, transactionId?: string, error?: string}>}
   */
  async processVipUpgrade(userId, targetLevel, guild) {
    try {
      // Validate upgrade first
      const validation = await this.validateVipUpgrade(userId, targetLevel);
      if (!validation.success) {
        return validation;
      }

      const { upgradeCost } = validation;

      // Get current VIP level for role management
      const userInfo = await vipRepository.getUserVipInfo(userId);
      const currentLevel = userInfo.success ? userInfo.vipLevel : 0;

      // Execute upgrade
      const upgradeResult = await vipRepository.upgradeVipLevel(userId, targetLevel, upgradeCost);
      if (!upgradeResult.success) {
        return upgradeResult;
      }

      // Update Discord role (async, don't wait for completion)
      vipRepository.updateUserVipRole(guild, userId, targetLevel, currentLevel)
        .then(roleResult => {
          if (!roleResult.success) {
            logger.warn('VIP role update failed, but upgrade was successful', {
              userId,
              targetLevel,
              guildId: guild?.id,
              error: roleResult.error
            });
          }
        })
        .catch(roleError => {
          logger.warn('VIP role update threw exception', {
            userId,
            targetLevel,
            guildId: guild?.id,
            error: roleError.message
          });
        });

      logger.info('VIP upgrade processed successfully', {
        userId,
        targetLevel,
        upgradeCost,
        newBalance: upgradeResult.newBalance,
        transactionId: upgradeResult.transactionId,
        guildId: guild?.id,
        module: 'VipService',
        function: 'processVipUpgrade'
      });

      return {
        success: true,
        newLevel: targetLevel,
        cost: upgradeCost,
        newBalance: upgradeResult.newBalance,
        transactionId: upgradeResult.transactionId
      };
    } catch (error) {
      logger.error('Error processing VIP upgrade', error, {
        userId,
        targetLevel,
        guildId: guild?.id,
        module: 'VipService',
        function: 'processVipUpgrade'
      });

      return { success: false, error: 'PROCESS_ERROR' };
    }
  }

  /**
   * Get paginated VIP levels for display
   * @param {number} currentLevel - User's current VIP level
   * @param {number} page - Page number (1-based)
   * @param {number} itemsPerPage - Items per page
   * @returns {Object} Paginated VIP data
   */
  getPaginatedVipLevels(currentLevel, page = 1, itemsPerPage = 5) {
    try {
      const vipLevelsToShow = getVipLevelsForDisplay(currentLevel);

      const totalPages = Math.ceil(vipLevelsToShow.length / itemsPerPage);
      const currentPage = Math.max(1, Math.min(page, totalPages));

      const startIndex = (currentPage - 1) * itemsPerPage;
      const endIndex = startIndex + itemsPerPage;
      const currentPageVips = vipLevelsToShow.slice(startIndex, endIndex);

      return {
        success: true,
        vipLevels: currentPageVips,
        pagination: {
          currentPage,
          totalPages,
          totalItems: vipLevelsToShow.length,
          itemsPerPage
        }
      };
    } catch (error) {
      logger.error('Error getting paginated VIP levels', error, {
        currentLevel,
        page,
        itemsPerPage,
        module: 'VipService',
        function: 'getPaginatedVipLevels'
      });

      return { success: false, error: 'PAGINATION_ERROR' };
    }
  }
}

export const vipService = new VipService();
