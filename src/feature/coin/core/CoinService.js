import { User } from '../../../database/models/User.js';
import { cooldownService } from './CooldownService.js';
import { COIN_CONFIG } from './config.js';
import { logger } from '../../../shared/utils/logger.js';

/**
 * CoinService - Core coin operations for chat rewards
 * Singleton pattern
 */
class CoinService {
  /**
   * Check if message qualifies for coin award
   * @param {Object} message - Discord message
   * @returns {boolean}
   */
  canAwardCoinForMessage(message) {
    // Check if author is bot
    if (message.author.bot) return false;

    // Check if channel is excluded
    if (COIN_CONFIG.EXCLUDED_CHANNEL_IDS.includes(message.channel.id)) return false;

    return true;
  }

  /**
   * Award coin for message with channel-specific logic
   * @param {string} userId - Discord user ID
   * @param {string} channelId - Discord channel ID
   * @returns {Promise<{success: boolean, awarded?: number, newBalance?: number, error?: string, channelType?: string, baseAmount?: number, multiplier?: number}>}
   */
  async awardCoinForMessage(userId, channelId) {
    try {
      // Determine coin amount and cooldown logic based on channel type
      let baseAmount;
      let shouldCheckCooldown = true;

      // Special channels: +1000 coin, NO cooldown
      if (COIN_CONFIG.SPECIAL_CHANNEL_IDS.includes(channelId)) {
        baseAmount = COIN_CONFIG.SPECIAL_CHANNEL_BONUS;
        shouldCheckCooldown = false;
      }
      // Premium channels: random + cooldown
      else if (COIN_CONFIG.PREMIUM_CHANNEL_IDS.includes(channelId)) {
        // Check cooldown
        if (shouldCheckCooldown) {
          const canAward = await cooldownService.canAwardCoin(userId);
          if (!canAward) {
            return { success: false, error: 'COOLDOWN_ACTIVE' };
          }

          // Update cooldown immediately
          await cooldownService.updateCooldown(userId);
        }

        baseAmount =
          Math.floor(
            Math.random() * (COIN_CONFIG.PREMIUM_CHANNEL_MAX - COIN_CONFIG.PREMIUM_CHANNEL_MIN + 1)
          ) + COIN_CONFIG.PREMIUM_CHANNEL_MIN;
      }
      // Normal channels: random + cooldown
      else {
        // Check cooldown
        if (shouldCheckCooldown) {
          const canAward = await cooldownService.canAwardCoin(userId);
          if (!canAward) {
            return { success: false, error: 'COOLDOWN_ACTIVE' };
          }

          // Update cooldown immediately
          await cooldownService.updateCooldown(userId);
        }

        baseAmount =
          Math.floor(
            Math.random() * (COIN_CONFIG.COIN_AMOUNT_MAX - COIN_CONFIG.COIN_AMOUNT_MIN + 1)
          ) + COIN_CONFIG.COIN_AMOUNT_MIN;
      }

      // Apply VIP multiplier
      const userDoc = await User.findOne({ userId }, 'vipLevel').lean();
      const vipLevel = userDoc?.vipLevel || 0;
      const { getVipLevelByUserLevel } = await import('../../../shared/constants/vip.js');
      const vipData = getVipLevelByUserLevel(vipLevel);
      const multiplier = vipData?.multiplier || 1.0;

      const finalAmount = Math.round(baseAmount * multiplier);

      // Award coins with multiplier
      const result = await User.findOneAndUpdate(
        { userId },
        { $inc: { coins: finalAmount } },
        { upsert: true, new: true }
      );

      // Log successful coin award
      logger.info(`User ${userId} received ${finalAmount} coin(s) from chat (base: ${baseAmount}, multiplier: ${multiplier}x)`, {
        module: 'CoinService',
        function: 'awardCoinForMessage',
        userId,
        channelId,
        baseAmount,
        finalAmount,
        multiplier,
        newBalance: result.coins,
        channelType: COIN_CONFIG.SPECIAL_CHANNEL_IDS.includes(channelId)
          ? 'special'
          : COIN_CONFIG.PREMIUM_CHANNEL_IDS.includes(channelId)
            ? 'premium'
            : 'normal'
      });

      // Không log transaction cho chat (để giảm database bloat)
      return {
        success: true,
        awarded: finalAmount,
        baseAmount,
        multiplier,
        newBalance: result.coins,
        channelType: COIN_CONFIG.SPECIAL_CHANNEL_IDS.includes(channelId)
          ? 'special'
          : COIN_CONFIG.PREMIUM_CHANNEL_IDS.includes(channelId)
            ? 'premium'
            : 'normal'
      };
    } catch (error) {
      logger.error('[CoinService] Error awarding coin for message', error, {
        module: 'CoinService',
        function: 'awardCoinForMessage',
        userId,
        channelId
      });
      return { success: false, error: 'DATABASE_ERROR' };
    }
  }
}

export const coinService = new CoinService();
