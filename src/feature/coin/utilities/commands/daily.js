import { createSuccessEmbed, createErrorEmbed } from '../../../../utils/createEmbed.js';
import { UTILITIES_MESSAGES } from '../messages.js';
import { User } from '../../../../database/models/User.js';
import { getVipLevelByUserLevel } from '../../../../database/data/vip.js';
import { utilitiesService } from '../UtilitiesService.js';
import { logger } from '../../../../shared/utils/logger.js';

// ==============================
//   UTILITIES: VIETNAM TIMEZONE
// ==============================

/**
 * Format date theo giờ Việt Nam (UTC+7)
 * Trả về dạng YYYY-MM-DD
 */
function getVietnamDateString(date) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(date);
}

/**
 * Kiểm tra xem hôm nay theo giờ Việt Nam user đã claim chưa
 */
function canClaimDaily(lastClaimAt) {
  if (!lastClaimAt) return true;

  const todayVN = getVietnamDateString(new Date());
  const lastClaimVN = getVietnamDateString(new Date(lastClaimAt));

  return todayVN !== lastClaimVN;
}

/**
 * Lấy timestamp thời điểm 00:00 ngày hôm sau theo giờ Việt Nam
 * Dùng cho Discord <t:...:R>
 */
function getNextClaimTimestamp() {
  const now = new Date();

  // Lấy string ngày hiện tại theo VN
  const todayVN = getVietnamDateString(now);

  // 00:00 VN hôm nay (chuẩn UTC+7)
  let nextVN = new Date(`${todayVN}T00:00:00+07:00`);

  // Nếu đã qua 00:00 VN thì chuyển sang ngày mai
  if (now.getTime() > nextVN.getTime()) {
    nextVN.setDate(nextVN.getDate() + 1);
  }

  return Math.floor(nextVN.getTime() / 1000);
}

// ==============================
//         DAILY EXECUTION
// ==============================
async function executeDaily(message) {
  try {
    const userId = message.author.id;

    logger.info('Daily command started', {
      userId,
      module: 'DailyCommand'
    });

    // Get user data
    const userData = await User.findOne({ userId })
      .select('coins vipLevel dailyIncome lastDailyClaimAt')
      .lean();

    if (!userData) {
      const embed = createErrorEmbed(UTILITIES_MESSAGES.ERRORS.USER_NOT_FOUND);
      return message.reply({ embeds: [embed] });
    }

    // ======================
    // CHECK DAILY VN TIME
    // ======================
    if (!canClaimDaily(userData.lastDailyClaimAt)) {
      const nextClaim = getNextClaimTimestamp();
      const embed = createErrorEmbed({
        title: UTILITIES_MESSAGES.DAILY.ALREADY_CLAIMED_TITLE,
        description: UTILITIES_MESSAGES.DAILY.ALREADY_CLAIMED_DESCRIPTION(
          Math.floor((nextClaim * 1000 - Date.now()) / (1000 * 60 * 60)),
          Math.floor(((nextClaim * 1000 - Date.now()) % (1000 * 60 * 60)) / (1000 * 60))
        )
      });
      return message.reply({ embeds: [embed] });
    }

    // VIP info
    const vipLevel = userData.vipLevel || 0;
    const vipData = getVipLevelByUserLevel(vipLevel);

    if (!vipData) {
      const embed = createErrorEmbed(UTILITIES_MESSAGES.ERRORS.DATABASE_ERROR);
      return message.reply({ embeds: [embed] });
    }

    // Calculate rewards
    const baseDailyReward = vipData.dailyReward;
    const shopIncome = userData.dailyIncome || 0;
    const totalBaseReward = baseDailyReward + shopIncome;
    const finalReward = Math.round(totalBaseReward * vipData.multiplier);

    // Update DB
    const now = new Date();
    await utilitiesService.updateUserBalance(userId, finalReward);
    await utilitiesService.updateLastDailyClaim(userId, now);

    // Log transaction (non-critical, continue even if fails)
    try {
      await utilitiesService.logTransaction({
        toUserId: userId,
        amount: finalReward,
        type: 'daily',
        description: finalReward.toString()
      });
    } catch (transactionError) {
      logger.warn('Failed to log daily transaction, but reward was granted', {
        userId,
        amount: finalReward,
        error: transactionError.message,
        module: 'DailyCommand'
      });
      // Continue execution - transaction logging failure shouldn't prevent reward
    }

    // Send success embed
    const embed = createSuccessEmbed({
      title: UTILITIES_MESSAGES.DAILY.SUCCESS_TITLE,
      description: UTILITIES_MESSAGES.DAILY.SUCCESS_DESCRIPTION(finalReward, 1, finalReward + Math.round(vipData.multiplier * 100)),
      fields: [
        {
          name: 'Thông tin VIP',
          value: `**VIP ${vipLevel}** (${vipData.multiplier}x multiplier)`,
          inline: true
        },
        {
          name: 'Phần thưởng cơ bản',
          value: `**${baseDailyReward.toLocaleString()}** 💰`,
          inline: true
        },
        {
          name: '🏪 Thu nhập từ shop',
          value: `**${shopIncome.toLocaleString()}** 💰`,
          inline: true
        },
        {
          name: 'Tổng trước nhân',
          value: `**${totalBaseReward.toLocaleString()}** 💰`,
          inline: true
        },
        {
          name: '🚀 Sau khi nhân VIP',
          value: `**${finalReward.toLocaleString()}** 💰`,
          inline: true
        },
        {
          name: '⏰ Thời gian claim tiếp theo',
          value: `<t:${getNextClaimTimestamp()}:R>`,
          inline: true
        }
      ]
    });

    await message.reply({ embeds: [embed] });

    logger.info('Daily reward claimed successfully', {
      userId,
      vipLevel,
      finalReward,
      module: 'DailyCommand'
    });

  } catch (error) {
    logger.error('Daily command error', error, {
      userId: message.author?.id,
      module: 'DailyCommand'
    });

    const errorEmbed = createErrorEmbed(UTILITIES_MESSAGES.ERRORS.DATABASE_ERROR);
    return message.reply({ embeds: [errorEmbed] });
  }
}

// ==============================
//       EXPORT COMMAND
// ==============================
export default {
  name: 'daily',
  aliases: ['d'],
  description: 'Nhận daily reward (1 lần/ngày theo giờ Việt Nam)',

  async execute(message) {
    await executeDaily(message);
  }
};
