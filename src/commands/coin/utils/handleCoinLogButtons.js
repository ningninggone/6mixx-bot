import { createWarningEmbed, createInfoEmbed } from '../../../utils/createEmbed.js';
import { getTransactionHistory, getUserDisplayString } from './coinService.js';
import { COIN_CONFIG } from '../../../config/coin.js';
import { ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js';

// Transaction types
const TRANSACTION_TYPES = {
  ALL: 'all',
  INCOMING: 'incoming',
  OUTGOING: 'outgoing'
};

const ITEMS_PER_PAGE = 10;

/**
 * Get transaction type text
 * @param {string} type - Transaction type
 * @returns {string} Display text
 */
function getTransactionTypeText(type) {
  switch (type) {
    case 'award':
      return 'Nhận từ chat';
    case 'transfer':
      return 'Chuyển coin';
    case 'admin_add':
      return 'Admin cộng';
    case 'admin_remove':
      return 'Admin trừ';
    default:
      return type;
  }
}

/**
 * Create field for transaction list
 * @param {Object} transaction - Transaction object
 * @param {string} userId - User ID để highlight
 * @param {Object} guild - Guild object để fetch user info
 * @returns {Promise<Object>} Field object
 */
async function createTransactionField(transaction, userId, guild) {
  const timestamp = new Date(transaction.createdAt).toLocaleString('vi-VN');
  const typeText = getTransactionTypeText(transaction.type);
  const amount = transaction.amount.toLocaleString();

  let description = '';

  if (transaction.type === 'transfer') {
    if (transaction.fromUserId === userId) {
      description = `➡️ Chuyển ${amount}${COIN_CONFIG.EMOJI_VNMIXX_COIN} cho <@${transaction.toUserId}>`;
    } else {
      description = `⬅️ Nhận ${transaction.amount - transaction.fee}${COIN_CONFIG.EMOJI_VNMIXX_COIN} từ <@${transaction.fromUserId}>`;
    }
  } else if (transaction.type === 'award') {
    description = `🎯 ${typeText}: +${amount}${COIN_CONFIG.EMOJI_VNMIXX_COIN}`;
  } else if (transaction.type === 'admin_add') {
    const adminDisplay = transaction.fromUserId
      ? await getUserDisplayString(transaction.fromUserId, guild)
      : 'Unknown Admin';
    description = `Quản trị viên ${adminDisplay} cộng ${amount}${COIN_CONFIG.EMOJI_VNMIXX_COIN}`;
  } else if (transaction.type === 'admin_remove') {
    const adminDisplay = transaction.fromUserId
      ? await getUserDisplayString(transaction.fromUserId, guild)
      : 'Unknown Admin';
    description = `Quản trị viên ${adminDisplay} trừ ${amount}${COIN_CONFIG.EMOJI_VNMIXX_COIN}`;
  }

  return {
    name: timestamp,
    value: description,
    inline: false
  };
}

/**
 * Create navigation buttons
 * @param {string} filter - Current filter
 * @param {string} targetUserId - User ID whose history is being viewed
 * @param {string} requesterId - User ID who requested the command
 * @param {number} currentPage - Current page
 * @param {number} totalPages - Total pages
 * @returns {ActionRowBuilder} Navigation row
 */
function createNavigationButtons(filter, targetUserId, requesterId, currentPage, totalPages) {
  return new ActionRowBuilder().addComponents(
    new ButtonBuilder({
      customId: `coinlog_first_${filter}_${targetUserId}_${requesterId}`,
      label: '⏪ Đầu',
      style: ButtonStyle.Secondary,
      disabled: currentPage === 1
    }),
    new ButtonBuilder({
      customId: `coinlog_prev_${filter}_${targetUserId}_${requesterId}`,
      label: '⬅️ Trước',
      style: ButtonStyle.Secondary,
      disabled: currentPage === 1
    }),
    new ButtonBuilder({
      customId: `coinlog_next_${filter}_${targetUserId}_${requesterId}`,
      label: 'Tiếp ➡️',
      style: ButtonStyle.Secondary,
      disabled: currentPage >= totalPages
    }),
    new ButtonBuilder({
      customId: `coinlog_last_${filter}_${targetUserId}_${requesterId}`,
      label: 'Cuối ⏩',
      style: ButtonStyle.Secondary,
      disabled: currentPage >= totalPages
    })
  );
}

/**
 * Create filter buttons
 * @param {string} currentFilter - Current filter
 * @param {string} targetUserId - User ID whose history is being viewed
 * @param {string} requesterId - User ID who requested the command
 * @returns {ActionRowBuilder} Filter row
 */
function createFilterButtons(currentFilter, targetUserId, requesterId) {
  return new ActionRowBuilder().addComponents(
    new ButtonBuilder({
      customId: `coinlog_filter_all_${targetUserId}_${requesterId}`,
      label: 'Tất cả',
      style: currentFilter === TRANSACTION_TYPES.ALL ? ButtonStyle.Primary : ButtonStyle.Secondary
    }),
    new ButtonBuilder({
      customId: `coinlog_filter_incoming_${targetUserId}_${requesterId}`,
      label: 'Nhận vào',
      style:
        currentFilter === TRANSACTION_TYPES.INCOMING ? ButtonStyle.Primary : ButtonStyle.Secondary
    }),
    new ButtonBuilder({
      customId: `coinlog_filter_outgoing_${targetUserId}_${requesterId}`,
      label: 'Chuyển đi',
      style:
        currentFilter === TRANSACTION_TYPES.OUTGOING ? ButtonStyle.Primary : ButtonStyle.Secondary
    })
  );
}

/**
 * Handle coinlog button interactions
 * @param {ButtonInteraction} interaction - Discord button interaction
 */
export async function handleCoinLogButtons(interaction) {
  const customId = interaction.customId;

  // Parse customId: coinlog_[action]_[filter]_[targetUserId]_[requesterId]
  // or: coinlog_[action]_[filter]_[targetUserId]_[requesterId]_[page]
  const parts = customId.split('_');
  if (parts.length < 4 || parts[0] !== 'coinlog') return false;

  const action = parts[1];
  let filter = parts[2];
  let targetUserId = parts[3];
  let requesterId = parts[4];
  let currentPage = 1;

  // Handle navigation buttons (have page number)
  if (['first', 'prev', 'next', 'last'].includes(action) && parts.length >= 6) {
    currentPage = parseInt(parts[5]);
  }

  // Check if user is the one who requested
  if (interaction.user.id !== requesterId) {
    await interaction.reply({
      content: 'Bạn không thể sử dụng nút này!',
      ephemeral: true
    });
    return true;
  }

  // Handle filter change
  if (action === 'filter') {
    filter = parts[2]; // all, incoming, outgoing
    currentPage = 1; // Reset to first page when changing filter
  }

  // Calculate new page
  let newPage = currentPage;
  const result = await getTransactionHistory(targetUserId, filter, 1, ITEMS_PER_PAGE);

  if (result.totalTransactions === 0) {
    const embed = createWarningEmbed({
      title: 'Không có giao dịch',
      description: 'Không có giao dịch nào cho bộ lọc này.'
    });

    await interaction.update({
      embeds: [embed],
      components: []
    });
    return true;
  }

  switch (action) {
    case 'first':
      newPage = 1;
      break;
    case 'prev':
      newPage = Math.max(1, currentPage - 1);
      break;
    case 'next':
      newPage = Math.min(result.totalPages, currentPage + 1);
      break;
    case 'last':
      newPage = result.totalPages;
      break;
    case 'filter':
      newPage = 1;
      break;
  }

  // Get new data
  const newResult = await getTransactionHistory(
    targetUserId,
    filter,
    newPage,
    ITEMS_PER_PAGE,
    interaction.guild
  );

  // Get target user info
  let targetUsername = 'Unknown';
  try {
    const targetUser = await interaction.guild.members.fetch(targetUserId).catch(() => null);
    targetUsername = targetUser?.user?.username || targetUserId;
  } catch {
    // Keep default
  }

  // Tạo embed
  const filterText = filter === 'all' ? 'Tất cả' : filter === 'incoming' ? 'Nhận vào' : 'Chuyển đi';

  const embed = createInfoEmbed({
    title: `📊 Lịch sử giao dịch ${targetUsername}`,
    fields: [],
    footer: {
      text: `Trang ${newResult.currentPage}/${newResult.totalPages} | Bộ lọc: ${filterText} | Tổng: ${newResult.totalTransactions} giao dịch`
    },
    hasTimestamp: true
  });

  // Thêm fields cho mỗi transaction
  const fields = await Promise.all(
    newResult.transactions.map(tx => createTransactionField(tx, targetUserId, interaction.guild))
  );
  embed.addFields(fields);

  // Tạo buttons
  const navRow = createNavigationButtons(
    filter,
    targetUserId,
    requesterId,
    newResult.currentPage,
    newResult.totalPages
  );
  const filterRow = createFilterButtons(filter, targetUserId, requesterId);

  await interaction.update({
    embeds: [embed],
    components: [navRow, filterRow]
  });

  return true;
}
