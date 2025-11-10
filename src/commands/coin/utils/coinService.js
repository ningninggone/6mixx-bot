import { User } from '../../../database/models/User.js';
import { CoinTransaction } from '../../../database/models/CoinTransaction.js';
import { COIN_CONFIG } from '../../../config/coin.js';
import { canAwardCoin, updateCooldown } from './cooldownManager.js';

/**
 * Generate unique transaction ID
 * @returns {string} Transaction ID
 */
function generateTransactionId() {
  return `txn_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * Get user display string for embeds
 * @param {string} userId - Discord user ID
 * @returns {string} User mention format
 */
export async function getUserDisplayString(userId) {
  // Simply return mention format - Discord will handle display
  return `<@${userId}>`;
}

/**
 * Log transaction vào database
 * @param {Object} transactionData - Transaction data
 * @returns {Promise<void>}
 */
export async function logTransaction(transactionData) {
  try {
    const transaction = new CoinTransaction({
      transactionId: generateTransactionId(),
      ...transactionData
    });
    await transaction.save();
  } catch (error) {
    console.error('❌ Lỗi khi log transaction:', error);
    // Không throw error để không ảnh hưởng đến logic chính
  }
}

/**
 * Award coin cho user (kiểm tra cooldown per-user và update)
 * @param {string} userId - Discord user ID
 * @param {string} guildId - Discord guild ID (dùng cho logging)
 * @returns {Promise<Object>} { success: boolean, awarded: number, newBalance: number }
 */
export async function awardCoin(userId, guildId) {
  try {
    // Kiểm tra cooldown per-user
    const canAward = await canAwardCoin(userId);
    if (!canAward) {
      return { success: false, awarded: 0, reason: 'COOLDOWN_ACTIVE' };
    }

    // Update cooldown ngay lập tức
    await updateCooldown(userId);

    // Tính toán số coin ngẫu nhiên từ MIN đến MAX
    const awardedAmount = Math.floor(
      Math.random() * (COIN_CONFIG.COIN_AMOUNT_MAX - COIN_CONFIG.COIN_AMOUNT_MIN + 1)
    ) + COIN_CONFIG.COIN_AMOUNT_MIN;

    // Award coin cho user
    const result = await User.findOneAndUpdate(
      { userId },
      { $inc: { coins: awardedAmount } },
      { upsert: true, new: true }
    );

    // Log transaction
    await logTransaction({
      guildId,
      toUserId: userId,
      amount: awardedAmount,
      type: 'award',
      description: 'Nhận coin từ chat'
    });

    return {
      success: true,
      awarded: awardedAmount,
      newBalance: result.coins
    };
  } catch (error) {
    console.error('❌ Lỗi khi award coin:', error);
    return { success: false, awarded: 0, reason: 'DATABASE_ERROR' };
  }
}

/**
 * Lấy số dư coin của user
 * @param {string} userId - Discord user ID
 * @returns {Promise<number>} Số coin (0 nếu không có tài khoản)
 */
export async function getUserBalance(userId) {
  try {
    const user = await User.findOne({ userId }, 'coins').lean();
    return user?.coins || 0;
  } catch (error) {
    console.error('❌ Lỗi khi lấy balance:', error);
    return 0;
  }
}

/**
 * Lấy tổng số trang của leaderboard
 * @returns {Promise<number>} Tổng số trang
 */
export async function getLeaderboardTotalPages(limit = COIN_CONFIG.LEADERBOARD_PAGE_SIZE) {
  try {
    const totalUsers = await User.countDocuments({ coins: { $gt: 0 } });
    const totalPages = Math.ceil(totalUsers / limit);
    return Math.min(totalPages, COIN_CONFIG.MAX_LEADERBOARD_PAGES);
  } catch (error) {
    console.error('❌ Lỗi khi lấy tổng số trang leaderboard:', error);
    return 1;
  }
}

/**
 * Lấy xếp hạng của user theo số coin
 * @param {string} userId - Discord user ID
 * @returns {Promise<number|null>} Xếp hạng (1-based) hoặc null nếu không có rank
 */
export async function getUserRank(userId) {
  try {
    const user = await User.findOne({ userId }, 'coins').lean();
    if (!user || user.coins <= 0) return null;

    // Đếm số user có coin nhiều hơn user này
    const usersWithMoreCoins = await User.countDocuments({
      coins: { $gt: user.coins }
    });

    return usersWithMoreCoins + 1;
  } catch (error) {
    console.error('❌ Lỗi khi lấy rank của user:', error);
    return null;
  }
}

/**
 * Transfer coin từ user này sang user khác
 * @param {string} fromUserId - User gửi
 * @param {string} toUserId - User nhận
 * @param {number} amount - Số coin chuyển
 * @returns {Promise<Object>} { success: boolean, fee: number, received: number, senderBalance: number, receiverBalance: number }
 */
export async function transferCoins(fromUserId, toUserId, amount) {
  try {
    // Validate amount
    if (!Number.isInteger(amount) || amount <= 0) {
      return { success: false, reason: 'INVALID_AMOUNT' };
    }

    if (amount < COIN_CONFIG.MIN_TRANSFER_AMOUNT) {
      return { success: false, reason: 'MINIMUM_AMOUNT' };
    }

    // Tính phí
    const fee = Math.floor(amount * (COIN_CONFIG.TRANSFER_FEE_PERCENT / 100));
    const received = amount - fee;
    const totalDeduct = amount; // Trừ toàn bộ amount từ sender

    // Kiểm tra balance sender
    const senderBalance = await getUserBalance(fromUserId);
    if (senderBalance < totalDeduct) {
      return { success: false, reason: 'INSUFFICIENT_BALANCE' };
    }

    // Thực hiện transfer trong transaction-like (không có real transaction trong MongoDB)
    // Update sender
    const senderResult = await User.findOneAndUpdate(
      { userId: fromUserId },
      { $inc: { coins: -totalDeduct } },
      { new: true }
    );

    // Update receiver
    const receiverResult = await User.findOneAndUpdate(
      { userId: toUserId },
      { $inc: { coins: received } },
      { upsert: true, new: true }
    );

    // Log transaction
    await logTransaction({
      guildId: 'global', // Transfer có thể cross-guild
      fromUserId,
      toUserId,
      amount,
      fee,
      type: 'transfer',
      description: `Chuyển coin từ ${fromUserId} đến ${toUserId}`
    });

    return {
      success: true,
      fee,
      received,
      senderBalance: senderResult.coins,
      receiverBalance: receiverResult.coins
    };
  } catch (error) {
    console.error('❌ Lỗi khi transfer coin:', error);
    return { success: false, reason: 'DATABASE_ERROR' };
  }
}

/**
 * Lấy leaderboard với pagination
 * @param {number} page - Trang (bắt đầu từ 1)
 * @param {number} limit - Số users mỗi trang
 * @returns {Promise<Object>} { users: Array, totalPages: number, totalUsers: number }
 */
export async function getLeaderboard(
  page = 1,
  limit = COIN_CONFIG.LEADERBOARD_PAGE_SIZE
) {
  try {
    // Validate page
    if (page < 1) page = 1;
    if (limit < 1) limit = COIN_CONFIG.LEADERBOARD_PAGE_SIZE;

    // Tính skip
    const skip = (page - 1) * limit;

    // Query với sort và pagination
    const users = await User.find({ coins: { $gt: 0 } })
      .sort({ coins: -1 })
      .skip(skip)
      .limit(limit)
      .lean();

    // Đếm total users
    const totalUsers = await User.countDocuments({ coins: { $gt: 0 } });
    const totalPages = Math.ceil(totalUsers / limit);

    // Limit max pages
    const maxPages = Math.min(totalPages, COIN_CONFIG.MAX_LEADERBOARD_PAGES);

    // Resolve usernames
    const processedUsers = [];
    for (const [index, user] of users.entries()) {
      const rank = skip + index + 1;
      const username = await getUserDisplayString(user.userId);

      processedUsers.push({
        rank,
        userId: user.userId,
        username,
        coins: user.coins
      });
    }

    return {
      users: processedUsers,
      totalPages: maxPages,
      totalUsers,
      currentPage: Math.min(page, maxPages)
    };
  } catch (error) {
    console.error('❌ Lỗi khi lấy leaderboard:', error);
    return { users: [], totalPages: 0, totalUsers: 0, currentPage: 1 };
  }
}

/**
 * Thêm coin cho user (admin function)
 * @param {string} userId - Discord user ID
 * @param {number} amount - Số coin thêm
 * @returns {Promise<Object>} { success: boolean, newBalance: number }
 */
export async function addCoins(userId, amount, fromUserId = null) {
  try {
    if (!Number.isInteger(amount) || amount <= 0) {
      return { success: false, reason: 'INVALID_AMOUNT' };
    }

    const result = await User.findOneAndUpdate(
      { userId },
      { $inc: { coins: amount } },
      { upsert: true, new: true }
    );

    // Log transaction
    await logTransaction({
      guildId: 'admin', // Admin actions
      fromUserId,
      toUserId: userId,
      amount,
      type: 'admin_add',
      description: `Admin thêm ${amount} coin`
    });

    return { success: true, newBalance: result.coins };
  } catch (error) {
    console.error('❌ Lỗi khi add coin:', error);
    return { success: false, reason: 'DATABASE_ERROR' };
  }
}

/**
 * Trừ coin của user (admin function)
 * @param {string} userId - Discord user ID
 * @param {number} amount - Số coin trừ
 * @returns {Promise<Object>} { success: boolean, newBalance: number }
 */
export async function removeCoins(userId, amount, fromUserId = null) {
  try {
    if (!Number.isInteger(amount) || amount <= 0) {
      return { success: false, reason: 'INVALID_AMOUNT' };
    }

    // Kiểm tra balance
    const currentBalance = await getUserBalance(userId);
    if (currentBalance < amount) {
      return { success: false, reason: 'INSUFFICIENT_BALANCE', currentBalance };
    }

    const result = await User.findOneAndUpdate(
      { userId },
      { $inc: { coins: -amount } },
      { new: true }
    );

    // Log transaction
    await logTransaction({
      guildId: 'admin', // Admin actions
      fromUserId,
      toUserId: userId,
      amount,
      type: 'admin_remove',
      description: `Admin trừ ${amount} coin`
    });

    return { success: true, newBalance: result.coins };
  } catch (error) {
    console.error('❌ Lỗi khi remove coin:', error);
    return { success: false, reason: 'DATABASE_ERROR' };
  }
}

/**
 * Lấy lịch sử giao dịch của user
 * @param {string} userId - Discord user ID
 * @param {string} filter - Filter type: 'all', 'incoming', 'outgoing'
 * @param {number} page - Trang (bắt đầu từ 1)
 * @param {number} limit - Số items mỗi trang
 * @param {Object} guild - Discord guild object để resolve usernames
 * @returns {Promise<Object>} { transactions: Array, totalPages: number, totalTransactions: number }
 */
export async function getTransactionHistory(
  userId,
  filter = 'all',
  page = 1,
  limit = COIN_CONFIG.TRANSACTION_LOG_PAGE_SIZE,
  guild = null
) {
  try {
    // Validate page
    if (page < 1) page = 1;
    if (limit < 1) limit = COIN_CONFIG.TRANSACTION_LOG_PAGE_SIZE;

    // Build query based on filter
    let query = {};

    switch (filter) {
      case 'incoming':
        query.toUserId = userId;
        break;
      case 'outgoing':
        query.fromUserId = userId;
        break;
      case 'all':
      default:
        query.$or = [{ toUserId: userId }, { fromUserId: userId }];
        break;
    }

    // Count total
    const totalTransactions = await CoinTransaction.countDocuments(query);
    const totalPages = Math.ceil(totalTransactions / limit);

    // Query with pagination
    const skip = (page - 1) * limit;
    const transactions = await CoinTransaction.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean();

    // Resolve user display strings if guild is provided
    if (guild) {
      for (const transaction of transactions) {
        if (transaction.fromUserId && transaction.fromUserId !== userId) {
          transaction.fromUserDisplay = await getUserDisplayString(transaction.fromUserId);
        }
        if (transaction.toUserId && transaction.toUserId !== userId) {
          transaction.toUserDisplay = await getUserDisplayString(transaction.toUserId);
        }
      }
    }

    return {
      transactions,
      totalPages: Math.min(totalPages, COIN_CONFIG.MAX_TRANSACTION_PAGES), // Limit max pages
      totalTransactions,
      currentPage: Math.min(page, totalPages || 1)
    };
  } catch (error) {
    console.error('❌ Lỗi khi lấy transaction history:', error);
    return { transactions: [], totalPages: 0, totalTransactions: 0, currentPage: 1 };
  }
}
