import { createSuccessEmbed, createErrorEmbed } from '../../../utils/createEmbed.js';
import { User } from '../../../database/models/User.js';
import { getVipLevelByUserLevel } from '../../../database/data/vip.js';
import { transactionService } from '../services/index.js';
import { COIN_CONFIG } from '../utils/config.js';
import { logger } from '../../../utils/logger.js';

// ===============================
//   UTILITIES: VIETNAM TIMEZONE
// ===============================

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

// ===============================
//         DAILY EXECUTION
// ===============================
async function executeDaily(message) {
  try {
    const userId = message.author.id;
    logger.info(`Daily command started for user ${userId}`);

    // Get user data
    const userData = await User.findOne({ userId })
      .select('coins vipLevel dailyIncome lastDailyClaimAt')
      .lean();

    if (!userData) {
      return message.reply({
        embeds: [
          createErrorEmbed({
            title: '❌ Lỗi',
            description: 'Không tìm thấy thông tin người dùng!'
          })
        ]
      });
    }

    // ======================
    // CHECK DAILY VN TIME
    // ======================
    if (!canClaimDaily(userData.lastDailyClaimAt)) {
      return message.reply({
        embeds: [
          createErrorEmbed({
            title: '⏰ Chưa đến giờ claim',
            description:
              `Bạn đã claim daily hôm nay rồi!\n\n` +
              `Thời gian claim tiếp theo: **<t:${getNextClaimTimestamp()}:R>**`
          })
        ]
      });
    }

    // VIP info
    const vipLevel = userData.vipLevel || 0;
    const vipData = getVipLevelByUserLevel(vipLevel);

    if (!vipData) {
      return message.reply({
        embeds: [
          createErrorEmbed({
            title: '❌ Lỗi hệ thống',
            description: 'Không tìm thấy thông tin VIP!'
          })
        ]
      });
    }

    // Rewards
    const baseDailyReward = vipData.dailyReward;
    const shopIncome = userData.dailyIncome || 0;
    const totalBaseReward = baseDailyReward + shopIncome;

    const finalReward = Math.round(totalBaseReward * vipData.multiplier);

    // Update DB
    const now = new Date();
    await User.findOneAndUpdate(
      { userId },
      {
        $inc: { coins: finalReward },
        $set: { lastDailyClaimAt: now }
      }
    );

    // Log transaction
    await transactionService.logTransaction({
      toUserId: userId,
      amount: finalReward,
      type: 'daily',
      description: `Daily reward VIP ${vipLevel} (${vipData.multiplier}x)`
    });

    // Send success embed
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
          value: `<t:${getNextClaimTimestamp()}:R>`,
          inline: true
        }
      ],
      color: '#FFD700'
    });

    await message.reply({ embeds: [embed] });
  } catch (error) {
    logger.error('Daily command error', error);

    return message.reply({
      embeds: [
        createErrorEmbed({
          title: '❌ Lỗi hệ thống',
          description: 'Có lỗi xảy ra khi claim daily reward!'
        })
      ]
    });
  }
}

// ===============================
//       EXPORT COMMAND
// ===============================
export default {
  name: 'daily',
  aliases: ['d'],
  description: 'Nhận daily reward (1 lần/ngày theo giờ Việt Nam)',

  async execute(message) {
    await executeDaily(message);
  }
};
