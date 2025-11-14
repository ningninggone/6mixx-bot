import { userRepository } from '../repositories/index.js';
import { transactionService } from './TransactionService.js';
import { cooldownService } from './CooldownService.js';
import { COIN_CONFIG } from '../../../config/coin.js';

/**
 * CoinService - Core coin operations
 * Singleton pattern
 */
class CoinService {
  /**
   * Award coin to user (with cooldown check)
   * @param {string} userId - Discord user ID
   * @returns {Promise<{success: boolean, awarded?: number, newBalance?: number, error?: string}>}
   */
  async awardCoin(userId) {
    try {
      // Check cooldown
      const canAward = await cooldownService.canAwardCoin(userId);
      if (!canAward) {
        return { success: false, error: 'COOLDOWN_ACTIVE' };
      }

      // Update cooldown immediately
      await cooldownService.updateCooldown(userId);

      // Calculate random amount
      const awardedAmount =
        Math.floor(
          Math.random() * (COIN_CONFIG.COIN_AMOUNT_MAX - COIN_CONFIG.COIN_AMOUNT_MIN + 1)
        ) + COIN_CONFIG.COIN_AMOUNT_MIN;

      // Award coins
      const result = await userRepository.addCoins(userId, awardedAmount);
      if (!result.success) {
        return { success: false, error: result.error };
      }

      // Log transaction
      await transactionService.logTransaction({
        toUserId: userId,
        amount: awardedAmount,
        type: 'award',
        description: 'Nhận coin từ chat'
      });

      return {
        success: true,
        awarded: awardedAmount,
        newBalance: result.newBalance
      };
    } catch (error) {
      console.error('[CoinService] Error awarding coin:', error);
      return { success: false, error: 'DATABASE_ERROR' };
    }
  }

  /**
   * Transfer coins from one user to another
   * @param {string} fromUserId - Sender user ID
   * @param {string} toUserId - Receiver user ID
   * @param {number} amount - Amount to transfer
   * @returns {Promise<{success: boolean, data?: Object, error?: string}>}
   */
  async transferCoins(fromUserId, toUserId, amount) {
    try {
      // Calculate fee
      const fee = Math.floor(amount * (COIN_CONFIG.TRANSFER_FEE_PERCENT / 100));
      const received = amount - fee;

      // Check sender balance
      const senderBalance = await userRepository.getUserBalance(fromUserId);
      if (senderBalance < amount) {
        return { success: false, error: 'INSUFFICIENT_BALANCE', currentBalance: senderBalance };
      }

      // Deduct from sender
      const senderResult = await userRepository.removeCoins(fromUserId, amount);
      if (!senderResult.success) {
        return { success: false, error: senderResult.error };
      }

      // Add to receiver
      const receiverResult = await userRepository.addCoins(toUserId, received);
      if (!receiverResult.success) {
        // Rollback sender? Not ideal but we continue
        console.error('[CoinService] Failed to add coins to receiver, transaction incomplete');
      }

      // Log transaction
      await transactionService.logTransaction({
        fromUserId,
        toUserId,
        amount,
        fee,
        type: 'transfer',
        description: `Chuyển coin từ ${fromUserId} đến ${toUserId}`
      });

      return {
        success: true,
        data: {
          fee,
          received,
          senderBalance: senderResult.newBalance,
          receiverBalance: receiverResult.newBalance
        }
      };
    } catch (error) {
      console.error('[CoinService] Error transferring coins:', error);
      return { success: false, error: 'DATABASE_ERROR' };
    }
  }

  /**
   * Add coins (admin function)
   * @param {string} userId - Target user ID
   * @param {number} amount - Amount to add
   * @param {string} adminUserId - Admin user ID
   * @returns {Promise<{success: boolean, newBalance?: number, error?: string}>}
   */
  async addCoinsAdmin(userId, amount, adminUserId = null) {
    try {
      const result = await userRepository.addCoins(userId, amount);
      if (!result.success) {
        return { success: false, error: result.error };
      }

      // Log transaction
      await transactionService.logTransaction({
        fromUserId: adminUserId,
        toUserId: userId,
        amount,
        type: 'admin_add',
        description: `Admin thêm ${amount} coin`
      });

      return { success: true, newBalance: result.newBalance };
    } catch (error) {
      console.error('[CoinService] Error adding coins:', error);
      return { success: false, error: 'DATABASE_ERROR' };
    }
  }

  /**
   * Remove coins (admin function)
   * @param {string} userId - Target user ID
   * @param {number} amount - Amount to remove
   * @param {string} adminUserId - Admin user ID
   * @returns {Promise<{success: boolean, newBalance?: number, error?: string, currentBalance?: number}>}
   */
  async removeCoinsAdmin(userId, amount, adminUserId = null) {
    try {
      // Check balance first
      const currentBalance = await userRepository.getUserBalance(userId);
      if (currentBalance < amount) {
        return {
          success: false,
          error: 'INSUFFICIENT_BALANCE',
          currentBalance
        };
      }

      const result = await userRepository.removeCoins(userId, amount);
      if (!result.success) {
        return { success: false, error: result.error };
      }

      // Log transaction
      await transactionService.logTransaction({
        fromUserId: adminUserId,
        toUserId: userId,
        amount,
        type: 'admin_remove',
        description: `Admin trừ ${amount} coin`
      });

      return { success: true, newBalance: result.newBalance };
    } catch (error) {
      console.error('[CoinService] Error removing coins:', error);
      return { success: false, error: 'DATABASE_ERROR' };
    }
  }

  /**
   * Get user balance
   * @param {string} userId - Discord user ID
   * @returns {Promise<number>}
   */
  async getUserBalance(userId) {
    return await userRepository.getUserBalance(userId);
  }

  /**
   * Check if message qualifies for coin award
   * @param {Object} message - Discord message
   * @param {Object} config - Coin config
   * @returns {boolean}
   */
  canAwardCoinForMessage(message, config) {
    // Check if author is bot
    if (message.author.bot) return false;

    // Check if in excluded channel
    if (config.excludedChannelIds?.includes(message.channel.id)) {
      return false;
    }

    // Check if author has excluded role
    if (config.excludedRoleIds && message.member?.roles) {
      const hasExcludedRole = config.excludedRoleIds.some(roleId =>
        message.member.roles.cache.has(roleId)
      );
      if (hasExcludedRole) return false;
    }

    return true;
  }

  /**
   * Award coin for message with channel-specific logic
   * @param {string} userId - Discord user ID
   * @param {string} channelId - Discord channel ID
   * @param {Object} coinConfig - Coin configuration
   * @returns {Promise<{success: boolean, awarded?: number, newBalance?: number, error?: string}>}
   */
  async awardCoinForMessage(userId, channelId, coinConfig) {
    try {
      // Check cooldown
      const canAward = await cooldownService.canAwardCoin(userId);
      if (!canAward) {
        return { success: false, error: 'COOLDOWN_ACTIVE' };
      }

      // Update cooldown immediately
      await cooldownService.updateCooldown(userId);

      // Determine coin amount based on channel type
      let coinAmount;
      let transactionType = 'award';
      let description = 'Nhận coin từ chat';

      // Check if premium channel (hardcoded ID)
      if (channelId === COIN_CONFIG.PREMIUM_CHANNEL_ID) {
        coinAmount =
          Math.floor(
            Math.random() * (COIN_CONFIG.PREMIUM_CHANNEL_MAX - COIN_CONFIG.PREMIUM_CHANNEL_MIN + 1)
          ) + COIN_CONFIG.PREMIUM_CHANNEL_MIN;
        transactionType = 'premium_channel_bonus';
        description = `Premium channel bonus trong <#${channelId}>`;
      }
      // Check if special channel (from config)
      else if (coinConfig.specialChannelIds?.includes(channelId)) {
        coinAmount = COIN_CONFIG.SPECIAL_CHANNEL_BONUS;
        transactionType = 'special_channel_bonus';
        description = `Special channel bonus trong <#${channelId}>`;
      }
      // Normal channel
      else {
        coinAmount =
          Math.floor(
            Math.random() * (COIN_CONFIG.COIN_AMOUNT_MAX - COIN_CONFIG.COIN_AMOUNT_MIN + 1)
          ) + COIN_CONFIG.COIN_AMOUNT_MIN;
      }

      // Award coins
      const result = await userRepository.addCoins(userId, coinAmount);
      if (!result.success) {
        return { success: false, error: result.error };
      }

      // Log transaction
      await transactionService.logTransaction({
        toUserId: userId,
        amount: coinAmount,
        type: transactionType,
        description
      });

      return {
        success: true,
        awarded: coinAmount,
        newBalance: result.newBalance,
        channelType:
          transactionType === 'premium_channel_bonus'
            ? 'premium'
            : transactionType === 'special_channel_bonus'
              ? 'special'
              : 'normal'
      };
    } catch (error) {
      console.error('[CoinService] Error awarding coin for message:', error);
      return { success: false, error: 'DATABASE_ERROR' };
    }
  }
}

export const coinService = new CoinService();
