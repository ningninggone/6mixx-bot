/**
 * Coin Utilities Feature Messages
 * UI messages and embed generation for coin utilities operations
 */

import { MIXXCOIN_EMOJI } from '../../../shared/constants/emojis.js';
import { EMBED_COLOR } from '../../../shared/constants/colors.js';

export const UTILITIES_MESSAGES = {
  // Balance Messages
  BALANCE: {
    SUCCESS_TITLE: 'Thông tin tài khoản',
    SUCCESS_DESCRIPTION: (balance, rank) =>
      `Số dư hiện tại: **${balance.toLocaleString()}** ${MIXXCOIN_EMOJI}\nXếp hạng: **#${rank}**`,
    ADMIN_VIEW_TITLE: 'Thông tin tài khoản',
    ADMIN_VIEW_DESCRIPTION: (user, balance, rank) =>
      `Người dùng: ${user}\nSố dư: **${balance.toLocaleString()}** ${MIXXCOIN_EMOJI}\nXếp hạng: **#${rank}**`
  },

  // Daily Messages
  DAILY: {
    SUCCESS_TITLE: 'Nhận thưởng hàng ngày',
    SUCCESS_DESCRIPTION: (reward) =>
      `Bạn đã nhận **${reward.toLocaleString()}** ${MIXXCOIN_EMOJI}!`,

    ALREADY_CLAIMED_TITLE: 'Đã nhận thưởng hôm nay',
    ALREADY_CLAIMED_DESCRIPTION: (hours, minutes) =>
      `Bạn đã nhận thưởng hôm nay rồi!\n\nThời gian còn lại: **${hours}h ${minutes}m**`,

    FIRST_TIME_TITLE: 'Chào mừng đến với hệ thống thưởng hàng ngày!',
    FIRST_TIME_DESCRIPTION: (reward) =>
      `Đây là lần đầu tiên bạn nhận thưởng!\n\nBạn đã nhận **${reward.toLocaleString()}** ${MIXXCOIN_EMOJI}`
  },

  // Error Messages
  ERRORS: {
    UNKNOWN_ERROR: {
      title: 'Lỗi không xác định',
      description: 'Bạn có thể thử lại hoặc liên hệ với Quản trị viên để được hỗ trợ.'
    },

    PERMISSION_DENIED: {
      title: 'Không có quyền',
      description: 'Bạn không có quyền xem thông tin tài khoản của người khác.'
    },

    USER_NOT_FOUND: {
      title: 'Người dùng không tồn tại',
      description: 'Không tìm thấy thông tin người dùng này.'
    }
  }
};

/**
 * Create balance embed for user
 * @param {Object} params - Parameters
 * @param {Object} params.user - Discord user object
 * @param {number} params.balance - User balance
 * @param {number} params.vipLevel - User VIP level
 * @param {number} params.dailyIncome - User daily income
 * @param {Object} params.vipData - VIP data
 * @returns {Object} Embed data
 */
export function createBalanceEmbed({ user, balance, vipLevel, dailyIncome, vipData }) {
  const emoji = MIXXCOIN_EMOJI;
  const vipMultiplier = vipData?.multiplier || 1.0;
  const vipDailyReward = vipData?.dailyReward || 0;
  const totalDailyIncome = Math.floor((dailyIncome + vipDailyReward) * vipMultiplier);

  return {
    title: UTILITIES_MESSAGES.BALANCE.SUCCESS_TITLE,
    fields: [
      {
        name: 'Họ và tên:',
        value: `${user}`,
        inline: false
      },
      {
        name: 'Số dư hiện tại:',
        value: `**${balance.toLocaleString()}** ${emoji}`,
        inline: false
      },
      {
        name: 'VIP',
        value: `**${vipLevel}**`,
        inline: false
      },
      {
        name: 'Thu nhập hàng ngày',
        value: `**${totalDailyIncome.toLocaleString()}** ${emoji}`,
        inline: false
      },
      {
        name: 'Hạn mức chuyển khoản',
        value: `**${vipData?.dailyTransferLimit?.toLocaleString() || 0}** ${emoji}`,
        inline: false
      },
      {
        name: 'Phí chuyển khoản',
        value: `**${((vipData?.transferFee || 0) * 100).toFixed(1)}%**`,
        inline: false
      }
    ],
    color: EMBED_COLOR.SUCCESS
  };
}

/**
 * Create daily reward success embed
 * @param {Object} params - Parameters
 * @param {number} params.finalReward - Final reward amount
 * @param {number} params.vipLevel - User VIP level
 * @param {Object} params.vipData - VIP data
 * @param {number} params.baseDailyReward - Base daily reward
 * @param {number} params.shopIncome - Shop income
 * @param {number} params.totalBaseReward - Total base reward
 * @param {number} params.nextClaimTimestamp - Next claim timestamp
 * @returns {Object} Embed data
 */
export function createDailySuccessEmbed({
  finalReward,
  vipLevel,
  vipData,
  baseDailyReward,
  shopIncome,
  totalBaseReward,
  nextClaimTimestamp
}) {
  const emoji = MIXXCOIN_EMOJI;

  return {
    title: UTILITIES_MESSAGES.DAILY.SUCCESS_TITLE,
    description: UTILITIES_MESSAGES.DAILY.SUCCESS_DESCRIPTION(finalReward),
    fields: [
      {
        name: 'Thông tin VIP',
        value: `**VIP ${vipLevel}** (${vipData.multiplier}x multiplier)`,
        inline: true
      },
      {
        name: 'Phần thưởng cơ bản',
        value: `**${baseDailyReward.toLocaleString()}** ${emoji}`,
        inline: true
      },
      {
        name: '🏪 Thu nhập từ shop',
        value: `**${shopIncome.toLocaleString()}** ${emoji}`,
        inline: true
      },
      {
        name: 'Tổng trước nhân',
        value: `**${totalBaseReward.toLocaleString()}** ${emoji}`,
        inline: true
      },
      {
        name: '🚀 Sau khi nhân VIP',
        value: `**${finalReward.toLocaleString()}** ${emoji}`,
        inline: true
      },
      {
        name: '⏰ Thời gian claim tiếp theo',
        value: `<t:${nextClaimTimestamp}:R>`,
        inline: true
      }
    ],
    color: EMBED_COLOR.SUCCESS
  };
}

/**
 * Get error embed data by error type
 * @param {string} errorType - Error type key from UTILITIES_MESSAGES.ERRORS
 * @param {Object} context - Additional context data
 * @returns {Object} Embed data
 */
export function getUtilitiesErrorEmbed(errorType) {
  const errorConfig = UTILITIES_MESSAGES.ERRORS[errorType];

  if (!errorConfig) {
    return getUtilitiesErrorEmbed('UNKNOWN_ERROR');
  }

  return {
    title: errorConfig.title,
    description: errorConfig.description,
    color: EMBED_COLOR.ERROR
  };
}
