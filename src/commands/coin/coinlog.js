import { hasAdministratorPermission } from '../../utils/checkPermissions.js';
import { createErrorEmbed, createWarningEmbed, createInfoEmbed } from '../../utils/createEmbed.js';
import { getTransactionHistory, getUserDisplayString } from './utils/coinService.js';
import { COIN_CONFIG } from '../../config/coin.js';
import { COIN_MESSAGES } from '../../messages/coin.js';
import { ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js';

// Transaction types
const TRANSACTION_TYPES = {
  ALL: 'all',
  INCOMING: 'incoming',
  OUTGOING: 'outgoing'
};

const ITEMS_PER_PAGE = 10;

/**
 * Parse page number from args
 * @param {string[]} args - Command arguments
 * @returns {number} Page number (default: 1)
 */
function parsePageNumber(args) {
  const pageArg = args.find(arg => !isNaN(arg) && parseInt(arg) > 0);
  return pageArg ? parseInt(pageArg) : 1;
}

/**
 * Parse filter from args
 * @param {string[]} args - Command arguments
 * @returns {string} Filter type
 */
function parseFilter(args) {
  if (args.includes('incoming') || args.includes('nhan') || args.includes('in')) {
    return TRANSACTION_TYPES.INCOMING;
  }
  if (args.includes('outgoing') || args.includes('chuyen') || args.includes('out')) {
    return TRANSACTION_TYPES.OUTGOING;
  }
  return TRANSACTION_TYPES.ALL;
}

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
      const toUserDisplay = transaction.toUserDisplay || `<@${transaction.toUserId}>`;
      description = `➡️ Chuyển ${amount}${COIN_CONFIG.EMOJI_VNMIXX_COIN} cho ${toUserDisplay}`;
    } else {
      const fromUserDisplay = transaction.fromUserDisplay || `<@${transaction.fromUserId}>`;
      description = `⬅️ Nhận ${transaction.amount - transaction.fee}${COIN_CONFIG.EMOJI_VNMIXX_COIN} từ ${fromUserDisplay}`;
    }
  } else if (transaction.type === 'award') {
    description = `🎯 ${typeText}: +${amount}${COIN_CONFIG.EMOJI_VNMIXX_COIN}`;
  } else if (transaction.type === 'admin_add') {
    const adminDisplay = transaction.fromUserId ? await getUserDisplayString(transaction.fromUserId, guild) : 'Unknown Admin';
    description = `Quản trị viên ${adminDisplay} cộng ${amount}${COIN_CONFIG.EMOJI_VNMIXX_COIN}`;
  } else if (transaction.type === 'admin_remove') {
    const adminDisplay = transaction.fromUserId ? await getUserDisplayString(transaction.fromUserId, guild) : 'Unknown Admin';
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

export default {
  name: 'coinlog',
  aliases: ['clog', 'cointransactions', 'cointhistory', 'lsgd', 'lichsugiaodich'],
  description: 'Xem lịch sử giao dịch coin',

  async execute(message, args) {
    try {
      // Xác định user cần xem lịch sử
      let targetUser = message.author;
      let targetUserId = message.author.id;

      // Admin có thể xem lịch sử của user khác
      if (hasAdministratorPermission(message.member)) {
        const mentionedUser = message.mentions.users.first();
        if (mentionedUser) {
          targetUser = mentionedUser;
          targetUserId = mentionedUser.id;
        }
      }

      // Parse filter và page
      const filter = parseFilter(args);
      const page = parsePageNumber(args);

      if (page < 1) {
        const embed = createWarningEmbed({
          title: 'Trang không hợp lệ',
          description: 'Số trang phải lớn hơn 0.'
        });
        return message.reply({ embeds: [embed] });
      }

      // Lấy transaction history
      const result = await getTransactionHistory(
        targetUserId,
        filter,
        page,
        ITEMS_PER_PAGE,
        message.guild
      );

      if (result.totalTransactions === 0) {
        const embed = createWarningEmbed({
          title: 'Không có giao dịch',
          description:
            targetUserId === message.author.id
              ? 'Bạn chưa có giao dịch coin nào.'
              : `<@${targetUserId}> chưa có giao dịch coin nào.`
        });
        return message.reply({ embeds: [embed] });
      }

      // Validate page
      if (page > result.totalPages) {
        const embed = createWarningEmbed({
          title: 'Trang không tồn tại',
          description: `Chỉ có ${result.totalPages} trang.`
        });
        return message.reply({ embeds: [embed] });
      }

      // Tạo embed
      const filterText =
        filter === 'all' ? 'Tất cả' : filter === 'incoming' ? 'Nhận vào' : 'Chuyển đi';

      const embed = createInfoEmbed({
        title: `📊 Lịch sử giao dịch ${targetUser.username}`,
        fields: [],
        footer: {
          text: `Trang ${result.currentPage}/${result.totalPages} | Bộ lọc: ${filterText} | Tổng: ${result.totalTransactions} giao dịch`
        },
        hasTimestamp: true
      });

      // Thêm fields cho mỗi transaction
      const fields = await Promise.all(result.transactions.map(tx => createTransactionField(tx, targetUserId, message.guild)));
      embed.addFields(fields);

      // Tạo buttons
      const navRow = createNavigationButtons(
        filter,
        targetUserId,
        message.author.id,
        result.currentPage,
        result.totalPages
      );
      const filterRow = createFilterButtons(filter, targetUserId, message.author.id);

      await message.reply({
        embeds: [embed],
        components: [navRow, filterRow]
      });
    } catch (error) {
      console.error('❌ Lỗi lệnh coinlog:', error);
      const errorEmbed = createErrorEmbed({
        title: COIN_MESSAGES.ERRORS.DATABASE_ERROR.title,
        description: COIN_MESSAGES.ERRORS.DATABASE_ERROR.description
      });
      await message.reply({ embeds: [errorEmbed] });
    }
  }
};
