// IMPORTANT: This feature must remain completely independent and not use
// any code, functions, or constants from src/commands/ directory.
// All functionality must be self-contained within the feature.

import { createEmbed } from '../../../../shared/utils/embed.js';
import { UTILITIES_CONFIG } from '../config.js';
import {
  createTransactionHistoryEmbed,
  createTransactionNavigation,
  createTransactionFilterButtons,
  getUtilitiesErrorEmbed
} from '../messages.js';
import { logger } from '../../../../shared/utils/logger.js';
import { hasAdministratorPermission } from '../../../../shared/utils/checkPermissions.js';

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
        const embed = createEmbed({
          title: 'Trang không hợp lệ',
          description: 'Số trang phải lớn hơn 0.',
          color: UTILITIES_CONFIG.COLORS.WARNING
        });
        return message.reply({ embeds: [embed] });
      }

      // Lấy transaction history
      const { utilitiesService } = await import('../UtilitiesService.js');
      const result = await utilitiesService.getTransactionHistory(
        targetUserId,
        filter,
        page,
        ITEMS_PER_PAGE
      );

      if (!result.success || result.totalTransactions === 0) {
        const isSelf = targetUserId === message.author.id;
        const embed = createEmbed({
          title: 'Không có giao dịch',
          description: isSelf
            ? 'Bạn chưa có giao dịch coin nào.'
            : `<@${targetUserId}> chưa có giao dịch coin nào.`,
          color: UTILITIES_CONFIG.COLORS.WARNING
        });
        return message.reply({ embeds: [embed] });
      }

      // Validate page
      if (page > result.totalPages) {
        const embed = createEmbed({
          title: 'Trang không tồn tại',
          description: `Chỉ có ${result.totalPages} trang.`,
          color: UTILITIES_CONFIG.COLORS.WARNING
        });
        return message.reply({ embeds: [embed] });
      }

      // Tạo embed
      const embed = createEmbed(createTransactionHistoryEmbed({
        username: targetUser.username,
        transactions: result.transactions,
        filter,
        currentPage: result.currentPage,
        totalPages: result.totalPages,
        totalTransactions: result.totalTransactions,
        targetUserId: targetUserId
      }));

      // Tạo buttons
      const navRow = await createTransactionNavigation(
        filter,
        targetUserId,
        result.currentPage,
        result.totalPages
      );
      const filterRow = await createTransactionFilterButtons(filter, targetUserId);

      const components = [];
      if (navRow) components.push(navRow);
      components.push(filterRow);

      await message.reply({
        embeds: [embed],
        components
      });

      logger.info('Transaction history displayed', {
        targetUserId,
        filter,
        page: result.currentPage,
        totalTransactions: result.totalTransactions,
        userId: message.author.id,
        module: 'CoinLogCommand'
      });

    } catch (error) {
      logger.error('Error in coinlog command', error, {
        userId: message.author.id,
        module: 'CoinLogCommand'
      });

      const errorEmbed = createEmbed(getUtilitiesErrorEmbed('UNKNOWN_ERROR'));
      await message.reply({ embeds: [errorEmbed] });
    }
  }
};
