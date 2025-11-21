import { COIN_CONFIG } from './config.js';
import { LEADERBOARD_MEDALS } from './constants.js';

/**
 * Format transaction description based on type and details
 * @param {Object} transaction - Transaction object
 * @param {string} userId - Current user ID for context
 * @param {boolean} isAdminDisplay - Whether to use admin display format (true for CoinHandler, false for coinlog)
 * @returns {string}
 */
export function formatTransactionDescription(transaction, userId) {
  const absAmount = Math.abs(transaction.amount).toLocaleString('vi-VN');
  const adminText = 'Quản trị viên';

  switch (transaction.type) {
    case 'transfer':
      if (transaction.fromUserId === userId) {
        const toUserDisplay = transaction.toUserDisplay || `<@${transaction.toUserId}>`;
        return `🔽 Chuyển tiền tới ${toUserDisplay}\nSố tiền: **${absAmount}** ${COIN_CONFIG.EMOJI_MIXX_COIN}`;
      } else {
        const fromUserDisplay = transaction.fromUserDisplay || `<@${transaction.fromUserId}>`;
        return `🔼 Nhận tiền từ ${fromUserDisplay}\nSố tiền: **${absAmount}** ${COIN_CONFIG.EMOJI_MIXX_COIN}`;
      }

    case 'admin_add': {
      const adminDisplay =
        transaction.description && transaction.description !== adminText
          ? `<@${transaction.description}>`
          : adminText;
      return `🔼 Cộng tiền bởi ${adminDisplay}\nSố tiền: **${absAmount}** ${COIN_CONFIG.EMOJI_MIXX_COIN}`;
    }

    case 'admin_remove': {
      const adminDisplay =
        transaction.description && transaction.description !== adminText
          ? `<@${transaction.description}>`
          : adminText;
      return `🔽 Trừ tiền bởi ${adminDisplay}\nSố tiền: **${absAmount}** ${COIN_CONFIG.EMOJI_MIXX_COIN}`;
    }

    case 'wordchain':
      return `🔼 Thưởng trò chơi **Nối Từ**\nSố tiền: **${absAmount}** ${COIN_CONFIG.EMOJI_MIXX_COIN}`;

    case 'confession_approve': {
      let desc = `🔼 Thưởng bài đăng Confession\nSố tiền: **${absAmount}** ${COIN_CONFIG.EMOJI_MIXX_COIN}`;
      if (transaction.description) {
        desc += `\n${transaction.description}`;
      }
      return desc;
    }

    case 'shop_purchase': {
      const [productName, quantity] = transaction.description.split('|');
      const qty = parseInt(quantity) || 1;
      return `🔽 Mua ${qty} cái **${productName}**\nSố tiền: **${absAmount}** ${COIN_CONFIG.EMOJI_MIXX_COIN}`;
    }

    case 'blackjack':
      // Xác định thắng hay thua dựa vào fromUserId/toUserId
      if (transaction.fromUserId === userId) {
        // Thua: mất tiền
        return `🔽 Phạt trò chơi **Xì Dách**\nSố tiền: **${absAmount}** ${COIN_CONFIG.EMOJI_MIXX_COIN}`;
      } else {
        // Thắng: nhận tiền
        return `🔼 Thưởng trò chơi **Xì Dách**\nSố tiền: **${absAmount}** ${COIN_CONFIG.EMOJI_MIXX_COIN}`;
      }

    case 'coinflip':
      // Xác định thắng hay thua dựa vào fromUserId/toUserId
      if (transaction.fromUserId === userId) {
        // Thua: mất tiền
        return `🔽 Phạt trò chơi **Tung Đồng Xu**\nSố tiền: **${absAmount}** ${COIN_CONFIG.EMOJI_MIXX_COIN}`;
      } else {
        // Thắng: nhận tiền
        return `🔼 Thưởng trò chơi **Tung Đồng Xu**\nSố tiền: **${absAmount}** ${COIN_CONFIG.EMOJI_MIXX_COIN}`;
      }

    case 'vip_upgrade':
      return `🔽 Nâng cấp lên **VIP ${transaction.description}**\nSố tiền: **${absAmount}** ${COIN_CONFIG.EMOJI_MIXX_COIN}`;

    default:
      return `❓ Giao dịch không xác định\nSố tiền: **${absAmount}** ${COIN_CONFIG.EMOJI_MIXX_COIN}`;
  }
}

/**
 * Format transaction type for display
 * @param {string} type - Transaction type
 * @returns {string}
 */
export function formatTransactionType(type) {
  const typeMap = {
    transfer: '💸 Chuyển coin',
    admin_add: '🔼 Admin thêm',
    admin_remove: '🔽 Admin trừ',
    wordchain_reward: '🎮 Thưởng từ nối',
    wordchain_penalty: '⚠️ Phạt từ nối',
    wordchain_winner: '🏆 Thắng từ nối',
    confession_reward: '💌 Thưởng confession'
  };

  return typeMap[type] || type;
}

/**
 * Get user display string (mention format)
 * @param {string} userId - Discord user ID
 * @returns {string}
 */
export function getUserDisplayString(userId) {
  return `<@${userId}>`;
}

/**
 * Parse channel IDs from command arguments
 * @param {string[]} args - Command arguments
 * @returns {string[]}
 */
export function parseChannelIds(args) {
  const channelIds = [];
  const channelRegex = /<#(\d+)>/g;

  for (const arg of args) {
    // Check if it's a mention format <#ID>
    const matches = arg.matchAll(channelRegex);
    for (const match of matches) {
      channelIds.push(match[1]);
    }

    // Check if it's raw ID (18-19 digits)
    if (/^\d{18,19}$/.test(arg)) {
      channelIds.push(arg);
    }
  }

  return [...new Set(channelIds)]; // Remove duplicates
}

/**
 * Parse role IDs from command arguments
 * @param {string[]} args - Command arguments
 * @returns {string[]}
 */
export function parseRoleIds(args) {
  const roleIds = [];
  const roleRegex = /<@&(\d+)>/g;

  for (const arg of args) {
    // Check if it's a mention format <@&ID>
    const matches = arg.matchAll(roleRegex);
    for (const match of matches) {
      roleIds.push(match[1]);
    }

    // Check if it's raw ID (18-19 digits)
    if (/^\d{18,19}$/.test(arg)) {
      roleIds.push(arg);
    }
  }

  return [...new Set(roleIds)]; // Remove duplicates
}

/**
 * Get medal emoji for rank
 * @param {number} rank - User rank (1-based)
 * @returns {string}
 */
export function getMedalEmoji(rank) {
  return LEADERBOARD_MEDALS[rank] || '';
}

/**
 * Format date to readable string (Vietnam timezone UTC+7)
 * @param {Date} date - Date object
 * @returns {string}
 */
export function formatDate(date) {
  return new Date(date).toLocaleString('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  });
}

/**
 * Truncate text with ellipsis
 * @param {string} text - Text to truncate
 * @param {number} maxLength - Maximum length
 * @returns {string}
 */
export function truncate(text, maxLength = 100) {
  if (text.length <= maxLength) return text;
  return text.substring(0, maxLength - 3) + '...';
}
