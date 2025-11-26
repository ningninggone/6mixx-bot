/**
 * Coin Utilities Feature Messages
 * UI messages and embed generation for coin utilities operations
 */

import { MIXXCOIN_EMOJI } from '../../../shared/constants/emojis.js';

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
    SUCCESS_DESCRIPTION: (reward, streak, nextReward) =>
      `Bạn đã nhận **${reward.toLocaleString()}** ${MIXXCOIN_EMOJI}!\n\nStreak: **${streak}** ngày\nPhần thưởng ngày mai: **${nextReward.toLocaleString()}** ${MIXXCOIN_EMOJI}`,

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
