/**
 * Coin Utilities Feature Messages
 * UI messages and embed generation for coin utilities operations
 *
 * IMPORTANT: This feature must remain completely independent and not use
 * any code, functions, or constants from src/commands/ directory.
 * All functionality must be self-contained within the feature.
 */

import { UTILITIES_CONFIG } from './config.js';

export const UTILITIES_MESSAGES = {
  // Balance Messages
  BALANCE: {
    SUCCESS_TITLE: 'Thông tin tài khoản'
  },

  // Daily Messages
  DAILY: {
    ALREADY_CLAIMED_TITLE: 'Đã nhận thưởng hôm nay',
    ALREADY_CLAIMED_DESCRIPTION: (hours, minutes) =>
      `Bạn đã nhận thưởng hôm nay rồi!\n\nThời gian còn lại: **${hours}h ${minutes}m**`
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
  const emoji = UTILITIES_CONFIG.EMOJIS.MIXX_COIN;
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
        name: 'Hạn mức chuyển khoản hàng ngày',
        value: `**${vipData?.dailyTransferLimit?.toLocaleString() || 0}** ${emoji}`,
        inline: false
      },
      {
        name: 'Phí chuyển khoản',
        value: `**${((vipData?.transferFee || 0) * 100).toFixed(1)}%**`,
        inline: false
      }
    ],
    color: UTILITIES_CONFIG.COLORS.SUCCESS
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
  totalBaseReward
}) {
  const emoji = UTILITIES_CONFIG.EMOJIS.MIXX_COIN;

  return {
    title: 'Thu nhập hàng ngày',
    description: `Hôm nay, bạn nhận được **${finalReward.toLocaleString()}** ${emoji}.`,
    fields: [
      {
        name: 'Thông tin VIP',
        value: `**VIP ${vipLevel}** (${vipData.multiplier}x multiplier)`,
        inline: false
      },
      {
        name: 'Thu nhập từ VIP',
        value: `**${baseDailyReward.toLocaleString()}** ${emoji}`,
        inline: false
      },
      {
        name: 'Thu nhập từ vật phẩm',
        value: `**${shopIncome.toLocaleString()}** ${emoji}`,
        inline: false
      },
      {
        name: 'Tổng thu nhập',
        value: `**${totalBaseReward.toLocaleString()}** ${emoji}`,
        inline: false
      },
      {
        name: 'Thu nhập sau khi nhân hệ số',
        value: `**${finalReward.toLocaleString()}** ${emoji}`,
        inline: false
      }
    ],
    color: UTILITIES_CONFIG.COLORS.SUCCESS
  };
}

/**
 * Get error embed data by error type
 * @param {string} errorType - Error type key from UTILITIES_MESSAGES.ERRORS
 * @param {Object} context - Additional context data
 * @returns {Object} Embed data
 */
/**
 * Create leaderboard embed
 * @param {Object} params - Parameters
 * @param {Array} params.users - Array of user objects with rank, vipLevel, coins, userId
 * @param {number} params.currentPage - Current page number
 * @param {number} params.totalPages - Total number of pages
 * @returns {Object} Embed data
 */
export function createLeaderboardEmbed({ users, currentPage, totalPages }) {
  // Create description with users
  let description = '';
  for (const user of users) {
    const displayName = `<@${user.userId}>`;
    description += `**#${user.rank}** ${displayName} — **VIP ${user.vipLevel}** (${user.coins.toLocaleString()} ${UTILITIES_CONFIG.EMOJIS.MIXX_COIN})\n`;
  }

  return {
    title: 'Bảng Xếp Hạng',
    description: description.trim(),
    footer: { text: `Trang ${currentPage}/${totalPages}` },
    color: UTILITIES_CONFIG.COLORS.SUCCESS
  };
}

/**
 * Create leaderboard navigation components
 * @param {number} currentPage - Current page number
 * @param {number} totalPages - Total number of pages
 * @param {string} userId - User ID who can use the buttons
 * @returns {Array} Array of ActionRow components
 */
export async function createLeaderboardNavigation(currentPage, totalPages, userId) {
  if (totalPages <= 1) {
    return [];
  }

  const { ActionRowBuilder, ButtonBuilder, ButtonStyle } = await import('discord.js');

  const navRow = new ActionRowBuilder().addComponents(
    new ButtonBuilder({
      customId: `leaderboard_first_${currentPage}_${userId}`,
      label: '⏪ Đầu',
      style: ButtonStyle.Secondary,
      disabled: currentPage === 1
    }),
    new ButtonBuilder({
      customId: `leaderboard_prev_${currentPage}_${userId}`,
      label: '⬅️ Trước',
      style: ButtonStyle.Secondary,
      disabled: currentPage === 1
    }),
    new ButtonBuilder({
      customId: `leaderboard_next_${currentPage}_${userId}`,
      label: 'Tiếp ➡️',
      style: ButtonStyle.Secondary,
      disabled: currentPage >= totalPages
    }),
    new ButtonBuilder({
      customId: `leaderboard_last_${currentPage}_${userId}`,
      label: 'Cuối ⏩',
      style: ButtonStyle.Secondary,
      disabled: currentPage >= totalPages
    })
  );

  return [navRow];
}

/**
 * Format date for display
 * @param {Date} date - Date to format
 * @returns {string} Formatted date string
 */
export function formatDate(date) {
  if (!date) return 'N/A';
  return new Date(date).toLocaleString('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  });
}

/**
 * Format transaction description
 * @param {Object} transaction - Transaction object
 * @param {string} userId - Current user ID
 * @returns {string} Formatted description
 */
export function formatTransactionDescription(transaction, userId) {
  const isIncoming = transaction.toUserId === userId;
  const amount = Math.abs(transaction.amount);
  const emoji = UTILITIES_CONFIG.EMOJIS.MIXX_COIN;
  const description = transaction.description || '';
  const amountLine = `\n**Số tiền:** **${amount.toLocaleString()}** ${emoji}`;

  let mainDescription = '';

  switch (transaction.type) {
    case 'transfer': {
      const otherUser = isIncoming ? transaction.fromUserId : transaction.toUserId;
      mainDescription = isIncoming ? `📈 Nhận xu từ <@${otherUser}>` : `📉 Gửi xu tới <@${otherUser}>`;
      break;
    }
    case 'admin_add': {
      // Description chứa admin ID hoặc 'Admin'
      const adminId = description && description !== 'Admin' ? description : 'admin';
      mainDescription = `📈 Quản trị viên <@${adminId}> cộng xu`;
      break;
    }
    case 'admin_remove': {
      // Description chứa admin ID hoặc 'Admin'
      const adminId2 = description && description !== 'Admin' ? description : 'admin';
      mainDescription = `📉 Quản trị viên <@${adminId2}> trừ xu`;
      break;
    }
    case 'vip_upgrade': {
      // Description chứa level (ví dụ: "14")
      const level = description || 'unknown';
      mainDescription = `📉 Nâng cấp lên **VIP ${level}**`;
      break;
    }
    case 'shop_purchase': {
      // Description format: "productName|quantity"
      const parts = description.split('|');
      if (parts.length >= 2) {
        const productName = parts[0];
        const quantity = parseInt(parts[1]) || 1;
        mainDescription = `📉 Mua **${quantity}** cái **${productName}**`;
      } else {
        mainDescription = 'Mua hàng';
      }
      break;
    }
    case 'daily':
      mainDescription = '📈 Thu nhập hàng ngày';
      break;
    case 'wordchain':
      mainDescription = transaction.fromUserId === userId ? '📉 **Phạt** trò chơi **Nối Từ**' : '📈 **Thưởng** trò chơi **Nối Từ**';
      break;
    case 'confession_approve':
      mainDescription = '📈 Thưởng bài đăng Confession';
      break;
    case 'giftcode':
      mainDescription = '📈 Nhận từ giftcode';
      break;
    case 'baucua':
      mainDescription = transaction.fromUserId === userId ? '📉 **Phạt** trò chơi **Bầu Cua**' : '📈 **Thưởng** trò chơi **Bầu Cua**';
      break;
    case 'blackjack':
      mainDescription = transaction.fromUserId === userId ? '📉 **Phạt** trò chơi **Xì Dách**' : '📈 **Thưởng** trò chơi **Xì Dách**';
      break;
    case 'coinflip':
      mainDescription = transaction.fromUserId === userId ? '📉 **Phạt** trò chơi **Tung Đồng Xu**' : '📈 **Thưởng** trò chơi **Tung Đồng Xu**';
      break;
    default:
      mainDescription = transaction.type;
      break;
  }

  return mainDescription + amountLine;
}

/**
 * Create transaction field for embed
 * @param {Object} transaction - Transaction object
 * @param {string} userId - Current user ID
 * @returns {Object} Field object
 */
export function createTransactionField(transaction, userId) {
  const timestamp = formatDate(transaction.createdAt || transaction.timestamp);
  const description = formatTransactionDescription(transaction, userId);

  return {
    name: timestamp,
    value: description,
    inline: false
  };
}

/**
 * Create transaction history embed
 * @param {Object} params - Parameters
 * @param {string} params.username - Target username
 * @param {Array} params.transactions - Array of transaction objects
 * @param {string} params.filter - Current filter
 * @param {number} params.currentPage - Current page
 * @param {number} params.totalPages - Total pages
 * @param {number} params.totalTransactions - Total transactions
 * @returns {Object} Embed data
 */
export function createTransactionHistoryEmbed({
  username,
  transactions,
  filter,
  currentPage,
  totalPages,
  totalTransactions,
  targetUserId
}) {
  const filterText = filter === 'all' ? 'Tất cả' : filter === 'incoming' ? 'Nhận vào' : 'Chuyển đi';

  return {
    title: `Lịch sử giao dịch của ${username}`,
    fields: transactions.map(tx => createTransactionField(tx, targetUserId || '')),
    footer: {
      text: `Trang ${currentPage}/${totalPages} | Bộ lọc: ${filterText} | Tổng: ${totalTransactions} giao dịch`
    },
    color: UTILITIES_CONFIG.COLORS.INFO
  };
}

/**
 * Create transaction navigation buttons
 * @param {string} filter - Current filter
 * @param {string} targetUserId - Target user ID
 * @param {number} currentPage - Current page
 * @param {number} totalPages - Total pages
 * @returns {ActionRowBuilder} Navigation buttons row
 */
export async function createTransactionNavigation(filter, targetUserId, currentPage, totalPages) {
  if (totalPages <= 1) {
    return null;
  }

  const { ActionRowBuilder, ButtonBuilder, ButtonStyle } = await import('discord.js');

  return new ActionRowBuilder().addComponents(
    new ButtonBuilder({
      customId: `coinlog_first_${filter}_${targetUserId}_${currentPage}`,
      label: '⏪ Đầu',
      style: ButtonStyle.Secondary,
      disabled: currentPage === 1
    }),
    new ButtonBuilder({
      customId: `coinlog_prev_${filter}_${targetUserId}_${currentPage}`,
      label: '⬅️ Trước',
      style: ButtonStyle.Secondary,
      disabled: currentPage === 1
    }),
    new ButtonBuilder({
      customId: `coinlog_next_${filter}_${targetUserId}_${currentPage}`,
      label: 'Tiếp ➡️',
      style: ButtonStyle.Secondary,
      disabled: currentPage >= totalPages
    }),
    new ButtonBuilder({
      customId: `coinlog_last_${filter}_${targetUserId}_${currentPage}`,
      label: 'Cuối ⏩',
      style: ButtonStyle.Secondary,
      disabled: currentPage >= totalPages
    })
  );
}

/**
 * Create transaction filter buttons
 * @param {string} currentFilter - Current filter
 * @param {string} targetUserId - Target user ID
 * @returns {ActionRowBuilder} Filter buttons row
 */
export async function createTransactionFilterButtons(currentFilter, targetUserId) {
  const { ActionRowBuilder, ButtonBuilder, ButtonStyle } = await import('discord.js');

  return new ActionRowBuilder().addComponents(
    new ButtonBuilder({
      customId: `coinlog_filter_all_${targetUserId}`,
      label: 'Tất cả',
      style: currentFilter === 'all' ? ButtonStyle.Primary : ButtonStyle.Secondary
    }),
    new ButtonBuilder({
      customId: `coinlog_filter_incoming_${targetUserId}`,
      label: 'Nhận vào',
      style: currentFilter === 'incoming' ? ButtonStyle.Primary : ButtonStyle.Secondary
    }),
    new ButtonBuilder({
      customId: `coinlog_filter_outgoing_${targetUserId}`,
      label: 'Chuyển đi',
      style: currentFilter === 'outgoing' ? ButtonStyle.Primary : ButtonStyle.Secondary
    })
  );
}

export function getUtilitiesErrorEmbed(errorType) {
  const errorConfig = UTILITIES_MESSAGES.ERRORS[errorType];

  if (!errorConfig) {
    return getUtilitiesErrorEmbed('UNKNOWN_ERROR');
  }

  return {
    title: errorConfig.title,
    description: errorConfig.description,
    color: UTILITIES_CONFIG.COLORS.ERROR
  };
}
