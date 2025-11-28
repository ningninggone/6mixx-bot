import { createEmbed } from '../../../../shared/utils/embed.js';
import { UTILITIES_MESSAGES, createDailySuccessEmbed, getUtilitiesErrorEmbed } from '../messages.js';
import { UTILITIES_CONFIG } from '../config.js';
import { User } from '../../../../database/models/User.js';
import { UserInventory } from '../../../../database/models/UserInventory.js';
import { getVipLevelByUserLevel } from '../../../../shared/constants/vip.js';
// import { utilitiesService } from '../UtilitiesService.js';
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
      .select('coins vipLevel lastDailyClaimAt')
      .lean();

    if (!userData) {
      const embed = createEmbed(getUtilitiesErrorEmbed('USER_NOT_FOUND'));
      return message.reply({ embeds: [embed] });
    }

    // Calculate daily income from UserInventory
    const dailyIncome = await calculateUserDailyIncome(userId);

    // ======================
    // CHECK DAILY VN TIME
    // ======================
    if (!canClaimDaily(userData.lastDailyClaimAt)) {
      const nextClaim = getNextClaimTimestamp();
      const embed = createEmbed({
        title: UTILITIES_MESSAGES.DAILY.ALREADY_CLAIMED_TITLE,
        description: UTILITIES_MESSAGES.DAILY.ALREADY_CLAIMED_DESCRIPTION(
          Math.floor((nextClaim * 1000 - Date.now()) / (1000 * 60 * 60)),
          Math.floor(((nextClaim * 1000 - Date.now()) % (1000 * 60 * 60)) / (1000 * 60))
        ),
        color: UTILITIES_CONFIG.COLORS.ERROR
      });
      return message.reply({ embeds: [embed] });
    }

    // VIP info
    const vipLevel = userData.vipLevel || 0;
    const vipData = getVipLevelByUserLevel(vipLevel);

    if (!vipData) {
      const embed = createEmbed(getUtilitiesErrorEmbed('UNKNOWN_ERROR'));
      return message.reply({ embeds: [embed] });
    }

    // Calculate rewards
    const baseDailyReward = vipData.dailyReward;
    const shopIncome = dailyIncome;
    const totalBaseReward = baseDailyReward + shopIncome;
    const finalReward = Math.round(totalBaseReward * vipData.multiplier);

    // Update DB
    const now = new Date();
    const { utilitiesService } = await import('../UtilitiesService.js');
    await utilitiesService.updateUserBalance(userId, finalReward);
    await utilitiesService.updateLastDailyClaim(userId, now);

    // Log transaction (non-critical, continue even if fails)
    try {
      const { utilitiesService } = await import('../UtilitiesService.js');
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
    const embed = createEmbed(createDailySuccessEmbed({
      finalReward,
      vipLevel,
      vipData,
      baseDailyReward,
      shopIncome,
      totalBaseReward
    }));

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

    const errorEmbed = createEmbed(getUtilitiesErrorEmbed('UNKNOWN_ERROR'));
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

/**
 * Calculate user's daily income from UserInventory
 * @param {string} userId - User ID
 * @returns {Promise<number>} - Total daily income
 */
async function calculateUserDailyIncome(userId) {
  try {
    const result = await UserInventory.aggregate([
      // Match user's inventory
      { $match: { userId, totalQuantity: { $gt: 0 } } },

      // Lookup product info to get dailyIncome
      {
        $lookup: {
          from: 'shopproducts',
          localField: 'productId',
          foreignField: '_id',
          as: 'product'
        }
      },
      { $unwind: '$product' },

      // Calculate income for each inventory item
      {
        $group: {
          _id: null,
          totalIncome: {
            $sum: { $multiply: ['$totalQuantity', '$product.dailyIncome'] }
          }
        }
      }
    ]);

    return result[0]?.totalIncome || 0;
  } catch (error) {
    logger.error('Error calculating user daily income', error, { userId });
    return 0;
  }
}
