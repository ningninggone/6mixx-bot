import { hasAdministratorPermission } from '../../../utils/checkPermissions.js';
import {
  createErrorEmbed,
  createWarningEmbed,
  createInfoEmbed
} from '../../../utils/createEmbed.js';
import { transactionService } from '../services/index.js';
import { COIN_CONFIG } from '../utils/config.js';
import { COIN_MESSAGES } from '../utils/messages.js';
import { formatDate } from '../utils/helpers.js';
import { ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js';
import { logger } from '../../../utils/logger.js';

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
 * Create field for transaction list
 */
function createTransactionField(transaction, userId) {
  const timestamp = formatDate(transaction.createdAt);
  const absAmount = Math.abs(transaction.amount).toLocaleString();

  let description = '';

  // Check if this is a shop purchase transaction (any type with 'Mua ' prefix)
  if (transaction.description && transaction.description.startsWith('Mua ')) {
    description = `➖ ${transaction.description}\nSố tiền: ${absAmount}${COIN_CONFIG.EMOJI_MIXX_COIN}`;
  } else {
    switch (transaction.type) {
      case 'transfer':
        if (transaction.fromUserId === userId) {
          const toUserDisplay = transaction.toUserDisplay || `<@${transaction.toUserId}>`;
          description = `➖ Chuyển tiền tới ${toUserDisplay}\nSố tiền: ${absAmount}${COIN_CONFIG.EMOJI_MIXX_COIN}`;
        } else {
          const fromUserDisplay = transaction.fromUserDisplay || `<@${transaction.fromUserId}>`;
          description = `➕ Nhận tiền từ ${fromUserDisplay}\nSố tiền: ${absAmount}${COIN_CONFIG.EMOJI_MIXX_COIN}`;
        }
        break;

      case 'admin_add': {
        const adminAddDisplay =
          transaction.description && transaction.description !== 'Admin'
            ? `<@${transaction.description}>`
            : 'Admin';
        description = `➕ Cộng tiền bởi ${adminAddDisplay}\nSố tiền: ${absAmount}${COIN_CONFIG.EMOJI_MIXX_COIN}`;
        break;
      }

      case 'admin_remove': {
        const adminRemoveDisplay =
          transaction.description && transaction.description !== 'Admin'
            ? `<@${transaction.description}>`
            : 'Admin';
        description = `➖ Trừ tiền bởi ${adminRemoveDisplay}\nSố tiền: ${absAmount}${COIN_CONFIG.EMOJI_MIXX_COIN}`;
        break;
      }

      case 'confession_approve': {
        let desc = `➕ Thưởng bài đăng Confession\nSố tiền: ${absAmount}${COIN_CONFIG.EMOJI_MIXX_COIN}`;
        if (transaction.description) {
          desc += `\n${transaction.description}`;
        }
        description = desc;
        break;
      }

      case 'wordchain':
        description = `➕ Thưởng trò chơi **Nối Từ**\nSố tiền: ${absAmount}${COIN_CONFIG.EMOJI_MIXX_COIN}`;
        break;

      case 'shop_purchase': {
        const productInfo = transaction.description || 'Sản phẩm';
        description = `➖ ${productInfo}\nSố tiền: ${absAmount}${COIN_CONFIG.EMOJI_MIXX_COIN}`;
        break;
      }

      case 'giftcode':
        description = `➕ Nhận từ Giftcode\nSố tiền: ${absAmount}${COIN_CONFIG.EMOJI_MIXX_COIN}`;
        break;

      case 'baucua':
        // Xác định thắng hay thua dựa vào fromUserId/toUserId
        if (transaction.fromUserId === userId) {
          // Thua: mất tiền
          description = `➖ Phạt trò chơi Bầu Cua\nSố tiền: ${absAmount}${COIN_CONFIG.EMOJI_MIXX_COIN}`;
        } else {
          // Thắng: nhận tiền
          description = `➕ Thưởng trò chơi **Bầu Cua**\nSố tiền: ${absAmount}${COIN_CONFIG.EMOJI_MIXX_COIN}`;
        }
        break;

      case 'blackjack':
        // Xác định thắng hay thua dựa vào fromUserId/toUserId
        if (transaction.fromUserId === userId) {
          // Thua: mất tiền
          description = `➖ Phạt trò chơi **Xì Dách**\nSố tiền: ${absAmount}${COIN_CONFIG.EMOJI_MIXX_COIN}`;
        } else {
          // Thắng: nhận tiền
          description = `➕ Thưởng trò chơi **Xì Dách**\nSố tiền: ${absAmount}${COIN_CONFIG.EMOJI_MIXX_COIN}`;
        }
        break;

      case 'coinflip':
        // Xác định thắng hay thua dựa vào fromUserId/toUserId
        if (transaction.fromUserId === userId) {
          // Thua: mất tiền
          description = `➖ Phạt trò chơi **Tung Đồng Xu**\nSố tiền: ${absAmount}${COIN_CONFIG.EMOJI_MIXX_COIN}`;
        } else {
          // Thắng: nhận tiền
          description = `➕ Thưởng trò chơi **Tung Đồng Xu**\nSố tiền: ${absAmount}${COIN_CONFIG.EMOJI_MIXX_COIN}`;
        }
        break;

      default:
        description = `❓ Giao dịch không xác định\nSố tiền: ${absAmount}${COIN_CONFIG.EMOJI_MIXX_COIN}`;
        break;
    }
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
  aliases: ['lsgd', 'ls'],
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
          title: COIN_MESSAGES.INFO.COINLOG.INVALID_PAGE.title,
          description: COIN_MESSAGES.INFO.COINLOG.INVALID_PAGE.description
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
        const isSelf = targetUserId === message.author.id;
        const embed = createWarningEmbed({
          title: COIN_MESSAGES.INFO.COINLOG.NO_TRANSACTIONS.title,
          description: COIN_MESSAGES.INFO.COINLOG.NO_TRANSACTIONS.description(isSelf, targetUserId)
        });
        return message.reply({ embeds: [embed] });
      }

      // Validate page
      if (page > result.data.totalPages) {
        const embed = createWarningEmbed({
          title: COIN_MESSAGES.INFO.COINLOG.PAGE_NOT_FOUND.title,
          description: COIN_MESSAGES.INFO.COINLOG.PAGE_NOT_FOUND.description(result.data.totalPages)
        });
        return message.reply({ embeds: [embed] });
      }

      // Tạo embed
      const filterText = COIN_MESSAGES.INFO.COINLOG.FILTER_TEXT(filter);

      const embed = createInfoEmbed({
        title: COIN_MESSAGES.INFO.COINLOG.title(targetUser.username),
        fields: [],
        footer: {
          text: `Trang ${result.data.currentPage}/${result.data.totalPages} | Bộ lọc: ${filterText} | Tổng: ${result.data.totalTransactions} giao dịch`
        },
        hasTimestamp: true
      });

      // Thêm fields cho mỗi transaction
      const fields = result.data.transactions.map(tx => createTransactionField(tx, targetUserId));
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
      logger.error('Lỗi lệnh coinlog', error, {
        module: 'CoinLogCommand',
        function: 'execute',
        user: message.author?.id
      });
      const errorEmbed = createErrorEmbed({
        title: COIN_MESSAGES.ERRORS.DATABASE_ERROR.title,
        description: COIN_MESSAGES.ERRORS.DATABASE_ERROR.description
      });
      await message.reply({ embeds: [errorEmbed] });
    }
  }
};
