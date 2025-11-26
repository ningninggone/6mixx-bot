/**
 * VIP Repository
 * Database operations for VIP upgrade system
 */

import mongoose from 'mongoose';
import { User } from '../../../database/models/User.js';
import { CoinTransaction } from '../../../database/models/CoinTransaction.js';
import { VIP_CONFIG } from './config.js';
import { getVipLevelByUserLevel } from '../../../shared/constants/vip.js';
import { logger } from '../../../shared/utils/logger.js';

/**
 * VIP Repository class for database operations
 */
class VipRepository {
  /**
   * Get user's VIP information
   * @param {string} userId - User ID
   * @returns {Promise<{success: boolean, vipLevel?: number, coins?: number, error?: string}>}
   */
  async getUserVipInfo(userId) {
    try {
      const user = await User.findOne({ userId }).select('vipLevel coins').lean();

      if (!user) {
        return { success: false, error: 'USER_NOT_FOUND' };
      }

      return {
        success: true,
        vipLevel: user.vipLevel || 0,
        coins: user.coins || 0
      };
    } catch (error) {
      logger.error('Error getting user VIP info', error, {
        userId,
        module: 'VipRepository',
        function: 'getUserVipInfo'
      });

      return { success: false, error: 'DATABASE_ERROR' };
    }
  }

  /**
   * Upgrade user's VIP level with transaction
   * @param {string} userId - User ID
   * @param {number} targetLevel - Target VIP level
   * @param {number} upgradeCost - Cost of upgrade
   * @returns {Promise<{success: boolean, newBalance?: number, transactionId?: string, error?: string}>}
   */
  async upgradeVipLevel(userId, targetLevel, upgradeCost) {
    const session = await mongoose.startSession();

    try {
      logger.info('Starting VIP upgrade transaction', {
        userId,
        targetLevel,
        upgradeCost,
        module: 'VipRepository',
        function: 'upgradeVipLevel'
      });

      let result = null;

      await session.withTransaction(async () => {
        // Update user VIP level and deduct coins
        const userUpdate = await User.findOneAndUpdate(
          { userId },
          {
            $inc: { coins: -upgradeCost },
            $set: { vipLevel: targetLevel }
          },
          { session, new: true }
        );

        if (!userUpdate) {
          throw new Error('User update failed');
        }

        // Log transaction
        const transaction = await CoinTransaction.create([{
          fromUserId: userId, // Người nâng cấp (sender)
          amount: upgradeCost,
          type: VIP_CONFIG.VIP_UPGRADE_TRANSACTION_TYPE,
          description: VIP_CONFIG.TRANSACTION_DESCRIPTION_FORMAT.replace('${level}', targetLevel)
        }], { session });

        result = {
          newBalance: userUpdate.coins,
          transactionId: transaction[0]._id.toString()
        };
      });

      logger.info('VIP upgrade transaction completed successfully', {
        userId,
        targetLevel,
        upgradeCost,
        newBalance: result.newBalance,
        transactionId: result.transactionId,
        module: 'VipRepository',
        function: 'upgradeVipLevel'
      });

      return {
        success: true,
        ...result
      };
    } catch (error) {
      logger.error('VIP upgrade transaction failed', error, {
        userId,
        targetLevel,
        upgradeCost,
        module: 'VipRepository',
        function: 'upgradeVipLevel'
      });

      return { success: false, error: 'TRANSACTION_FAILED' };
    } finally {
      await session.endSession();
    }
  }

  /**
   * Update user's Discord role based on VIP level
   * @param {Guild} guild - Discord guild object
   * @param {string} userId - User ID
   * @param {number} newVipLevel - New VIP level
   * @param {number} oldVipLevel - Old VIP level (optional)
   * @returns {Promise<{success: boolean, error?: string}>}
   */
  async updateUserVipRole(guild, userId, newVipLevel, oldVipLevel = null) {
    try {
      // Check if guild is available
      if (!guild) {
        logger.warn('Guild not available for VIP role update', {
          userId,
          newVipLevel,
          oldVipLevel,
          module: 'VipRepository',
          function: 'updateUserVipRole'
        });
        return { success: false, error: 'GUILD_NOT_AVAILABLE' };
      }

      logger.info('VIP role update requested', {
        guildId: guild.id,
        userId,
        oldVipLevel,
        newVipLevel,
        module: 'VipRepository',
        function: 'updateUserVipRole'
      });

      // Fetch member from guild
      const member = await guild.members.fetch(userId);

      // Get VIP level data
      const newVipData = getVipLevelByUserLevel(newVipLevel);
      const oldVipData = oldVipLevel !== null ? getVipLevelByUserLevel(oldVipLevel) : null;

      // Log role data for debugging
      if (logger.level === 'debug') {
        logger.debug('VIP role data', {
          newVipData: { level: newVipData?.level, roleId: newVipData?.roleId },
          oldVipData: { level: oldVipData?.level, roleId: oldVipData?.roleId }
        });
      }

      // Remove old VIP role if exists
      if (oldVipData?.roleId) {
        try {
          await member.roles.remove(oldVipData.roleId);
          logger.info('Removed old VIP role', {
            userId,
            roleId: oldVipData.roleId,
            oldLevel: oldVipLevel
          });
        } catch (removeError) {
          logger.warn('Failed to remove old VIP role (might not have it)', {
            userId,
            roleId: oldVipData.roleId,
            error: removeError.message
          });
        }
      }

      // Add new VIP role if exists
      if (newVipData?.roleId) {
        await member.roles.add(newVipData.roleId);
        logger.info('Added new VIP role', {
          userId,
          roleId: newVipData.roleId,
          newLevel: newVipLevel
        });
      }

      return { success: true };
    } catch (error) {
      logger.error('Error updating VIP role', error, {
        guildId: guild?.id,
        userId,
        oldVipLevel,
        newVipLevel,
        module: 'VipRepository',
        function: 'updateUserVipRole'
      });

      return { success: false, error: 'ROLE_UPDATE_FAILED' };
    }
  }
}

export const vipRepository = new VipRepository();
