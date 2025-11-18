import { User } from '../../../database/models/User.js';
import { transactionService, cacheRepository } from '../../coin/index.js';
import { COIN_CONFIG } from '../../coin/utils/config.js';
import { logger } from '../../../utils/logger.js';

/**
 * RewardService - Business logic cho coin rewards
 * Singleton pattern
 *
 * Responsibilities:
 * - Calculate word rewards
 * - Calculate winner bonus
 * - Calculate search penalties
 * - Award coins to players
 * - Log transactions
 */
class RewardService {
  /**
   * Calculate rewards cho tất cả players
   * @param {Array<Object>} players - Array of player objects
   * @param {string} winnerId - Winner user ID
   * @returns {Array<Object>} Array of reward objects
   */
  calculateRewards(players, winnerId) {
    const rewards = [];

    for (const player of players) {
      // Calculate word rewards
      const wordReward = player.wordsCount * COIN_CONFIG.WORDCHAIN_WORD_REWARD;

      // Calculate search penalty
      const searchPenalty = (player.searchCount || 0) * COIN_CONFIG.WORDCHAIN_SEARCH_PENALTY;

      // Check if winner
      const isWinner = player.userId === winnerId;
      const winnerBonus = isWinner ? COIN_CONFIG.WORDCHAIN_WINNER_BONUS : 0;

      // Calculate total (có thể âm nếu search nhiều)
      const total = wordReward + winnerBonus - searchPenalty;

      rewards.push({
        userId: player.userId,
        username: player.username,
        wordsCount: player.wordsCount,
        searchCount: player.searchCount || 0,
        wordReward,
        winnerBonus,
        searchPenalty,
        total
      });
    }

    return rewards;
  }

  /**
   * Award coins cho players và log transactions
   * @param {Array<Object>} rewards - Array từ calculateRewards()
   * @param {string} channelId - Channel ID (for logging)
   * @returns {Promise<{success: boolean, awarded: number}>} Result object
   */
  async awardCoins(rewards, channelId) {
    let totalAwarded = 0;

    try {
      // Award coins và log transactions cho mỗi player
      await Promise.all(
        rewards.map(async reward => {
          try {
            // Skip if no coin change (không log transaction 0 coin)
            if (reward.total === 0) {
              logger.info(`⏭️ ${reward.username} không có thay đổi coin`, {
                module: 'RewardService',
                function: 'awardCoins',
                userId: reward.userId
              });
              return;
            }

            // Apply multiplier to reward amount
            let multiplier = cacheRepository.getMultiplier(reward.userId);
            if (multiplier === null) {
              const user = await User.findOne({ userId: reward.userId });
              multiplier = user?.coinMultiplier || 1.0;
              cacheRepository.setMultiplier(reward.userId, multiplier);
            }

            const baseAmount = reward.total;
            const finalAmount = Math.round(baseAmount * multiplier);

            // Update coin balance with multiplier applied
            await User.findOneAndUpdate(
              { userId: reward.userId },
              { $inc: { coins: finalAmount } },
              { upsert: true }
            );

            // Log transaction
            // Thưởng (positive): toUserId (incoming filter)
            // Phạt (negative): fromUserId (outgoing filter)
            const transactionData = {
              amount: Math.abs(finalAmount),
              type: 'wordchain',
              channelId,
              description:
                multiplier !== 1.0
                  ? `Base: ${Math.abs(baseAmount)}, Multiplier: ${multiplier}x`
                  : undefined
            };

            if (reward.total > 0) {
              transactionData.toUserId = reward.userId; // Thưởng -> incoming
            } else {
              transactionData.fromUserId = reward.userId; // Phạt -> outgoing
            }

            await transactionService.logTransaction(transactionData);

            // Log success
            const action = reward.total > 0 ? 'nhận' : 'bị phạt';
            const amountText =
              multiplier !== 1.0
                ? `${Math.abs(finalAmount)} ${COIN_CONFIG.EMOJI_MIXX_COIN} (${Math.abs(baseAmount)} × ${multiplier}x)`
                : `${Math.abs(finalAmount)} ${COIN_CONFIG.EMOJI_MIXX_COIN}`;

            logger.info(`🎉 ${reward.username} ${action} ${amountText}`, {
              module: 'RewardService',
              function: 'awardCoins',
              userId: reward.userId,
              amount: finalAmount
            });

            totalAwarded += reward.total;
          } catch (error) {
            logger.error(`❌ Error awarding coin to ${reward.userId}`, error, {
              module: 'RewardService',
              function: 'awardCoins',
              userId: reward.userId
            });
          }
        })
      );

      return { success: true, awarded: totalAwarded };
    } catch (error) {
      logger.error('❌ Error in awardCoins', error, {
        module: 'RewardService',
        function: 'awardCoins',
        channelId
      });
      return { success: false, awarded: totalAwarded };
    }
  }

  /**
   * Format rewards cho display (embed fields)
   * @param {Array<Object>} rewards - Array từ calculateRewards()
   * @returns {string} Formatted string cho embed
   */
  formatRewardsForDisplay(rewards) {
    if (!rewards || rewards.length === 0) {
      return 'Không có phần thưởng';
    }

    return rewards
      .map(
        reward =>
          `<@${reward.userId}> ${reward.total > 0 ? '+' : ''}${reward.total.toLocaleString()} ${COIN_CONFIG.EMOJI_MIXX_COIN}`
      )
      .join('\n');
  }

  /**
   * Get reward summary (tổng số coin đã award)
   * @param {Array<Object>} rewards - Array từ calculateRewards()
   * @returns {{totalPositive: number, totalNegative: number, net: number}} Summary object
   */
  getRewardSummary(rewards) {
    const totalPositive = rewards.filter(r => r.total > 0).reduce((sum, r) => sum + r.total, 0);

    const totalNegative = rewards
      .filter(r => r.total < 0)
      .reduce((sum, r) => sum + Math.abs(r.total), 0);

    return {
      totalPositive,
      totalNegative,
      net: totalPositive - totalNegative
    };
  }
}

// Export singleton instance
export const rewardService = new RewardService();
