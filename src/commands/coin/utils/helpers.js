import { COIN_CONFIG } from './config.js';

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
        return `📉 Chuyển tiền tới ${toUserDisplay}\nSố tiền: **${absAmount}** ${COIN_CONFIG.EMOJI_MIXX_COIN}`;
      } else {
        const fromUserDisplay = transaction.fromUserDisplay || `<@${transaction.fromUserId}>`;
        return `📈 Nhận tiền từ ${fromUserDisplay}\nSố tiền: **${absAmount}** ${COIN_CONFIG.EMOJI_MIXX_COIN}`;
      }

    case 'admin_add': {
      const adminDisplay =
        transaction.description && transaction.description !== adminText
          ? `<@${transaction.description}>`
          : adminText;
      return `📈 Cộng tiền bởi ${adminDisplay}\nSố tiền: **${absAmount}** ${COIN_CONFIG.EMOJI_MIXX_COIN}`;
    }

    case 'admin_remove': {
      const adminDisplay =
        transaction.description && transaction.description !== adminText
          ? `<@${transaction.description}>`
          : adminText;
      return `📉 Trừ tiền bởi ${adminDisplay}\nSố tiền: **${absAmount}** ${COIN_CONFIG.EMOJI_MIXX_COIN}`;
    }

    case 'wordchain':
      return `📈 Thưởng trò chơi **Nối Từ**\nSố tiền: **${absAmount}** ${COIN_CONFIG.EMOJI_MIXX_COIN}`;

    case 'confession_approve': {
      let desc = `📈 Thưởng bài đăng Confession\nSố tiền: **${absAmount}** ${COIN_CONFIG.EMOJI_MIXX_COIN}`;
      if (transaction.description) {
        desc += `\n${transaction.description}`;
      }
      return desc;
    }

    case 'shop_purchase': {
      const [productName, quantity] = transaction.description.split('|');
      const qty = parseInt(quantity) || 1;
      return `📉 Mua ${qty} cái **${productName}**\nSố tiền: **${absAmount}** ${COIN_CONFIG.EMOJI_MIXX_COIN}`;
    }

    case 'blackjack':
      // Xác định thắng hay thua dựa vào fromUserId/toUserId
      if (transaction.fromUserId === userId) {
        // Thua: mất tiền
        return `📉 Phạt trò chơi **Xì Dách**\nSố tiền: **${absAmount}** ${COIN_CONFIG.EMOJI_MIXX_COIN}`;
      } else {
        // Thắng: nhận tiền
        return `📈 Thưởng trò chơi **Xì Dách**\nSố tiền: **${absAmount}** ${COIN_CONFIG.EMOJI_MIXX_COIN}`;
      }

    case 'coinflip':
      // Xác định thắng hay thua dựa vào fromUserId/toUserId
      if (transaction.fromUserId === userId) {
        // Thua: mất tiền
        return `📉 Phạt trò chơi **Tung Đồng Xu**\nSố tiền: **${absAmount}** ${COIN_CONFIG.EMOJI_MIXX_COIN}`;
      } else {
        // Thắng: nhận tiền
        return `📈 Thưởng trò chơi **Tung Đồng Xu**\nSố tiền: **${absAmount}** ${COIN_CONFIG.EMOJI_MIXX_COIN}`;
      }

    case 'vip_upgrade':
      return `📉 Nâng cấp lên **VIP ${transaction.description}**\nSố tiền: **${absAmount}** ${COIN_CONFIG.EMOJI_MIXX_COIN}`;

    default:
      return `❓ Giao dịch không xác định\nSố tiền: **${absAmount}** ${COIN_CONFIG.EMOJI_MIXX_COIN}`;
  }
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
