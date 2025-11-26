/**
 * VIP Feature Messages
 * UI messages and embed generation for VIP operations
 */

import { MIXXCOIN_EMOJI } from '../../../shared/constants/emojis.js';
import { EMBED_COLOR } from '../../../shared/constants/colors.js';
import { VIP_CONFIG } from './config.js';

export const VIP_MESSAGES = {
  // Success Messages
  SUCCESS: {
    UPGRADE_COMPLETED: {
      title: 'Nâng cấp VIP thành công'
    }
  },

  // Error Messages
  ERRORS: {
    INSUFFICIENT_COINS: {
      title: 'Không đủ xu',
      getDescription: (required, current, emoji = MIXXCOIN_EMOJI) =>
        `Bạn cần **${required.toLocaleString()}** ${emoji} để nâng cấp VIP.\n\nSố dư hiện tại: **${current.toLocaleString()}** ${emoji}`
    },

    INVALID_VIP_LEVEL: {
      title: 'Cấp VIP không hợp lệ',
      description: 'Cấp VIP bạn chọn không tồn tại hoặc không thể nâng cấp.'
    },

    ALREADY_MAX_LEVEL: {
      title: 'Đã đạt cấp tối đa',
      description: 'Bạn đã đạt cấp VIP tối đa rồi!'
    },

    UNKNOWN_ERROR: {
      title: 'Lỗi hệ thống',
      description: 'Bạn có thể thử lại hoặc liên hệ với Quản trị viên để được hỗ trợ.'
    }
  },

  // Info Messages
  INFO: {
    VIP_LIST: {
      getTitle: (page, totalPages) => `Danh sách VIP ${page}/${totalPages}`,
      getDescription: () => 'Chọn cấp VIP để xem chi tiết và nâng cấp:'
    },

    CONFIRM_UPGRADE: {
      title: 'Xác nhận nâng cấp VIP',
      getDescription: (cost, level, emoji = MIXXCOIN_EMOJI) =>
        `Bạn có muốn dùng **${cost.toLocaleString()}** ${emoji} để nâng cấp lên **VIP ${level}** không?`
    }
  }
};

/**
 * Create VIP list embed for a specific page
 * @param {Array} vipFields - Array of field objects
 * @param {number} currentPage - Current page number
 * @param {number} totalPages - Total number of pages
 * @returns {Object} Embed data
 */
export function createVipListEmbed(vipFields, currentPage, totalPages) {
  return {
    title: VIP_MESSAGES.INFO.VIP_LIST.getTitle(currentPage, totalPages),
    description: VIP_MESSAGES.INFO.VIP_LIST.getDescription(),
    fields: vipFields,
    color: VIP_CONFIG.COLORS.VIP_GOLD // VIP gold color
  };
}

/**
 * Create VIP upgrade confirmation embed
 * @param {Object} params - Parameters
 * @param {number} params.cost - Upgrade cost
 * @param {number} params.targetLevel - Target VIP level
 * @param {number} params.currentBalance - Current user balance
 * @param {Object} params.targetVipData - Target VIP level data
 * @returns {Object} Embed data
 */
export function createVipUpgradeConfirmEmbed({ cost, targetLevel, currentBalance, targetVipData }) {
  const emoji = MIXXCOIN_EMOJI;

  return {
    title: VIP_MESSAGES.INFO.CONFIRM_UPGRADE.title,
    description: VIP_MESSAGES.INFO.CONFIRM_UPGRADE.getDescription(cost, targetLevel, emoji),
    fields: [
      {
        name: 'Số dư hiện tại',
        value: `**${currentBalance.toLocaleString()}** ${emoji}`,
        inline: false
      },
      {
        name: 'Số dư sau nâng cấp',
        value: `**${(currentBalance - cost).toLocaleString()}** ${emoji}`,
        inline: false
      },
      {
        name: 'Quyền lợi VIP mới',
        value:
          `• Khả năng nhận ${emoji}: **${targetVipData.multiplier}x**\n` +
          `• Hạn mức chuyển tiền: **${targetVipData.dailyTransferLimit.toLocaleString()}** ${emoji}\n` +
          `• Thu nhập hàng ngày: **${targetVipData.dailyReward.toLocaleString()}** ${emoji}`,
        inline: false
      }
    ],
    color: VIP_CONFIG.COLORS.VIP_GOLD
  };
}

/**
 * Get success embed for VIP upgrade completion
 * @param {Object} params - Success parameters
 * @param {number} params.newLevel - New VIP level
 * @param {number} params.cost - Upgrade cost
 * @param {number} params.newBalance - Balance after upgrade
 * @returns {Object} Embed data
 */
export function createVipUpgradeSuccessEmbed({ newLevel, cost, newBalance }) {
  const emoji = MIXXCOIN_EMOJI;

  return {
    title: VIP_MESSAGES.SUCCESS.UPGRADE_COMPLETED.title,
    fields: [
      {
        name: 'Cấp VIP mới',
        value: `**VIP ${newLevel}**`,
        inline: false
      },
      {
        name: 'Phí nâng cấp',
        value: `**${cost.toLocaleString()}** ${emoji}`,
        inline: false
      },
      {
        name: 'Số dư hiện tại',
        value: `**${newBalance.toLocaleString()}** ${emoji}`,
        inline: false
      }
    ],
    color: EMBED_COLOR.SUCCESS
  };
}

/**
 * Get error embed data by error type
 * @param {string} errorType - Error type key from VIP_MESSAGES.ERRORS
 * @param {Object} context - Additional context data
 * @returns {Object} Embed data
 */
export function getVipErrorEmbed(errorType, context = {}) {
  const errorConfig = VIP_MESSAGES.ERRORS[errorType];

  if (!errorConfig) {
    return getVipErrorEmbed('UNKNOWN_ERROR');
  }

  let description = errorConfig.description;
  if (typeof errorConfig.getDescription === 'function') {
    description = errorConfig.getDescription(
      context.required || context.cost,
      context.current || context.balance
    );
  }

  return {
    title: errorConfig.title,
    description: description,
    color: EMBED_COLOR.ERROR
  };
}
