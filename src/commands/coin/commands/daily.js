import { createSuccessEmbed, createErrorEmbed } from '../../../utils/createEmbed.js';
import { User } from '../../../database/models/User.js';
import { getVipLevelByUserLevel } from '../../../database/data/vip.js';
import { transactionService } from '../../services/index.js';
import { COIN_CONFIG } from '../utils/config.js';
import { logger } from '../../../utils/logger.js';

/**
 * Check if user can claim daily reward
 * @param {Date} lastClaimAt - Last claim time
 * @returns {boolean} True if can claim
 */
function canClaimDaily(lastClaimAt) {
  if (!lastClaimAt) return true;

  // Simple daily check: 24 hours have passed
  const now = new Date();
  const lastClaim = new Date(lastClaimAt);
  const timeDiff = now.getTime() - lastClaim.getTime();
  const hoursDiff = timeDiff / (1000 * 60 * 60);

  return hoursDiff >= 24;
}

/**
 * Main daily command execution
 */
async function executeDaily(message) {
  try {
    const userId = message.author.id;
    logger.info(`Daily command started for user ${userId}`);

    // Get user data
    const userData = await User.findOne({ userId }).select('coins vipLevel dailyIncome lastDailyClaimAt').lean();
    logger.info(`User data retrieved: ${JSON.stringify(userData)}`);

    if (!userData) {
      const embed = createErrorEmbed({
        title: '❌ Lỗi',
        description: 'Không tìm thấy thông tin người dùng!'
      });
      return message.reply({ embeds: [embed] });
    }

    // Check if can claim daily
    if (!canClaimDaily(userData.lastDailyClaimAt)) {
      const nextClaimTime = new Date();
      nextClaimTime.setDate(nextClaimTime.getDate() + 1); // Tomorrow
      nextClaimTime.setHours(0, 0, 0, 0); // 00:00

      const embed = createErrorEmbed({
        title: '⏰ Chưa đến giờ claim',
        description: `Bạn đã claim daily hôm nay rồi!\n\nThời gian claim tiếp theo: **<t:${Math.floor(nextClaimTime.getTime() / 1000)}:R>**`
      });
      return message.reply({ embeds: [embed] });
    }

    // Get VIP data for multiplier and daily reward
    const vipLevel = userData.vipLevel || 0;
    const vipData = getVipLevelByUserLevel(vipLevel);

    if (!vipData) {
      const embed = createErrorEmbed({
        title: '❌ Lỗi hệ thống',
        description: 'Không tìm thấy thông tin VIP!'
      });
      return message.reply({ embeds: [embed] });
    }

    // Calculate rewards
    const baseDailyReward = vipData.dailyReward;
    const shopIncome = userData.dailyIncome || 0;
    const totalBaseReward = baseDailyReward + shopIncome;

    // Apply VIP multiplier
    const finalReward = Math.round(totalBaseReward * vipData.multiplier);

    // Update user data
    const now = new Date();
    logger.info(`Updating user ${userId} with reward: ${finalReward}`);
    const updateResult = await User.findOneAndUpdate(
      { userId },
      {
        $inc: { coins: finalReward },
        $set: { lastDailyClaimAt: now }
      }
    );
    logger.info(`User update result: ${!!updateResult}`);

    // Log transaction
    await transactionService.logTransaction({
      toUserId: userId,
      amount: finalReward,
      type: 'daily',
      description: `Daily reward VIP ${vipLevel} (${vipData.multiplier}x)`
    });

    // Create success embed
    const embed = createSuccessEmbed({
      title: '🎁 Daily Reward!',
      description: `Chúc mừng! Bạn đã nhận được **${finalReward.toLocaleString()}** ${COIN_CONFIG.EMOJI_MIXX_COIN} từ daily reward.`,
      fields: [
        {
          name: '⭐ Thông tin VIP',
          value: `**VIP ${vipLevel}** (${vipData.multiplier}x multiplier)`,
          inline: true
        },
        {
          name: '💰 Phần thưởng cơ bản',
          value: `**${baseDailyReward.toLocaleString()}** ${COIN_CONFIG.EMOJI_MIXX_COIN}`,
          inline: true
        },
        {
          name: '🏪 Thu nhập từ shop',
          value: `**${shopIncome.toLocaleString()}** ${COIN_CONFIG.EMOJI_MIXX_COIN}`,
          inline: true
        },
        {
          name: '✨ Tổng trước nhân',
          value: `**${totalBaseReward.toLocaleString()}** ${COIN_CONFIG.EMOJI_MIXX_COIN}`,
          inline: true
        },
        {
          name: '🚀 Sau khi nhân VIP',
          value: `**${finalReward.toLocaleString()}** ${COIN_CONFIG.EMOJI_MIXX_COIN}`,
          inline: true
        },
        {
          name: '⏰ Thời gian claim tiếp theo',
          value: `<t:${Math.floor((now.getTime() + 24 * 60 * 60 * 1000) / 1000)}:R>`,
          inline: true
        }
      ],
      color: '#FFD700'
    });

    await message.reply({ embeds: [embed] });

    logger.info(`Daily claim successful for user ${userId}`, {
      module: 'DailyCommand',
      function: 'executeDaily',
      vipLevel: vipLevel,
      baseReward: baseDailyReward,
      shopIncome: shopIncome,
      totalBase: totalBaseReward,
      finalReward: finalReward,
      multiplier: vipData.multiplier
    });

  } catch (error) {
    logger.error('Daily command error', error, {
      module: 'DailyCommand',
      function: 'executeDaily',
      user: message.author?.id
    });

    const embed = createErrorEmbed({
      title: '❌ Lỗi hệ thống',
      description: 'Có lỗi xảy ra khi claim daily reward!'
    });

    await message.reply({ embeds: [embed] });
  }
}

export default {
  name: 'daily',
  aliases: ['d'],
  description: 'Nhận daily reward (1 lần/ngày)',

  async execute(message) {
    try {
      logger.info('Daily command executed', {
        module: 'DailyCommand',
        function: 'execute',
        user: message.author?.id
      });

      await executeDaily(message);
    } catch (error) {
      logger.error('Daily command error', error, {
        module: 'DailyCommand',
        function: 'execute',
        user: message.author?.id
      });

      const embed = createErrorEmbed({
        title: '❌ Lỗi lệnh Daily',
        description: 'Có lỗi xảy ra khi thực hiện lệnh daily!'
      });

      await message.reply({ embeds: [embed] });
    }
  }
};
