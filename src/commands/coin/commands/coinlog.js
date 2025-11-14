import { hasAdministratorPermission } from '../../../utils/checkPermissions.js';
import { createErrorEmbed, createWarningEmbed, createInfoEmbed } from '../../../utils/createEmbed.js';
import { transactionService } from '../services/index.js';
import { COIN_CONFIG } from '../../../config/coin.js';
import { COIN_MESSAGES } from '../../../messages/coin.js';
import { formatDate } from '../utils/helpers.js';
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
 */
function parsePageNumber(args) {
  const pageArg = args.find(arg => !isNaN(arg) && parseInt(arg) > 0);
  return pageArg ? parseInt(pageArg) : 1;
}

/**
 * Parse filter from args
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
 */
function createTransactionField(transaction, userId) {
  const timestamp = formatDate(transaction.createdAt);
  const typeText = getTransactionTypeText(transaction.type);
  const amount = transaction.amount.toLocaleString();

  let description = '';

  if (transaction.type === 'transfer') {
    if (transaction.fromUserId === userId) {
      const toUserDisplay = transaction.toUserDisplay || `<@${transaction.toUserId}>`;
      description = `➡️ Chuyển ${amount}${COIN_CONFIG.EMOJI_MIXX_COIN} cho ${toUserDisplay}`;
    } else {
      const fromUserDisplay = transaction.fromUserDisplay || `<@${transaction.fromUserId}>`;
      description = `⬅️ Nhận ${transaction.amount - transaction.fee}${COIN_CONFIG.EMOJI_MIXX_COIN} từ ${fromUserDisplay}`;
    }
  } else if (transaction.type === 'award') {
    description = `🎯 ${typeText}: +${amount}${COIN_CONFIG.EMOJI_MIXX_COIN}`;
  } else if (transaction.type === 'admin_add') {
    const adminDisplay = transaction.fromUserId
      ? `<@${transaction.fromUserId}>`
      : 'Unknown Admin';
    description = `Quản trị viên ${adminDisplay} cộng ${amount}${COIN_CONFIG.EMOJI_MIXX_COIN}`;
  } else if (transaction.type === 'admin_remove') {
    const adminDisplay = transaction.fromUserId
      ? `<@${transaction.fromUserId}>`
      : 'Unknown Admin';
    description = `Quản trị viên ${adminDisplay} trừ ${amount}${COIN_CONFIG.EMOJI_MIXX_COIN}`;
  }

  return {
    name: timestamp,
    value: description,
    inline: false
  };
}

/**
 * Create navigation buttons
 */
function createNavigationButtons(filter, targetUserId, currentPage, totalPages) {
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
 * Create filter buttons
 */
function createFilterButtons(currentFilter, targetUserId) {
  return new ActionRowBuilder().addComponents(
    new ButtonBuilder({
      customId: `coinlog_filter_all_${targetUserId}`,
      label: 'Tất cả',
      style: currentFilter === TRANSACTION_TYPES.ALL ? ButtonStyle.Primary : ButtonStyle.Secondary
    }),
    new ButtonBuilder({
      customId: `coinlog_filter_incoming_${targetUserId}`,
      label: 'Nhận vào',
      style:
        currentFilter === TRANSACTION_TYPES.INCOMING ? ButtonStyle.Primary : ButtonStyle.Secondary
    }),
    new ButtonBuilder({
      customId: `coinlog_filter_outgoing_${targetUserId}`,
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
      const result = await transactionService.getTransactionHistory(
        targetUserId,
        filter,
        page,
        ITEMS_PER_PAGE,
        message.guild
      );

      if (!result.success || result.data.totalTransactions === 0) {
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
      if (page > result.data.totalPages) {
        const embed = createWarningEmbed({
          title: 'Trang không tồn tại',
          description: `Chỉ có ${result.data.totalPages} trang.`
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
          text: `Trang ${result.data.currentPage}/${result.data.totalPages} | Bộ lọc: ${filterText} | Tổng: ${result.data.totalTransactions} giao dịch`
        },
        hasTimestamp: true
      });

      // Thêm fields cho mỗi transaction
      const fields = result.data.transactions.map(tx =>
        createTransactionField(tx, targetUserId)
      );
      embed.addFields(fields);

      // Tạo buttons
      const navRow = createNavigationButtons(
        filter,
        targetUserId,
        result.data.currentPage,
        result.data.totalPages
      );
      const filterRow = createFilterButtons(filter, targetUserId);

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

