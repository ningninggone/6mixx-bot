import { hasAdministratorPermission } from '../../../../utils/checkPermissions.js';
import {
  createInfoEmbed,
  createWarningEmbed,
  createErrorEmbed
} from '../../../../utils/createEmbed.js';
import { giftcodeService } from '../../services/index.js';
import { COIN_CONFIG } from '../../utils/config.js';
import { COIN_MESSAGES } from '../../utils/messages.js';
import { ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js';
import { formatDate } from '../../utils/helpers.js';
import { logger } from '../../../../utils/logger.js';

// Constants
const ITEMS_PER_PAGE = 5;

// Filter types
const STATUS_FILTERS = {
  ALL: 'all',
  ACTIVE: 'active',
  INACTIVE: 'inactive'
};

const USAGE_FILTERS = {
  ALL: 'all',
  EXHAUSTED: 'exhausted',
  AVAILABLE: 'available'
};

/**
 * Parse status filter from args
 */
function parseStatusFilter(args) {
  if (args.includes('active') || args.includes('dangchay') || args.includes('running')) {
    return STATUS_FILTERS.ACTIVE;
  }
  if (args.includes('inactive') || args.includes('dung') || args.includes('stopped')) {
    return STATUS_FILTERS.INACTIVE;
  }
  return STATUS_FILTERS.ALL;
}

/**
 * Parse usage filter from args
 */
function parseUsageFilter(args) {
  if (args.includes('exhausted') || args.includes('hetluot') || args.includes('used')) {
    return USAGE_FILTERS.EXHAUSTED;
  }
  if (args.includes('available') || args.includes('conluot') || args.includes('unused')) {
    return USAGE_FILTERS.AVAILABLE;
  }
  return USAGE_FILTERS.ALL;
}

/**
 * Parse page number from args
 */
function parsePageNumber(args) {
  const pageArg = args.find(arg => !isNaN(arg) && parseInt(arg) > 0);
  return pageArg ? parseInt(pageArg) : 1;
}

/**
 * Create status filter buttons
 */
function createStatusFilterButtons(currentStatusFilter, currentUsageFilter, page) {
  return new ActionRowBuilder().addComponents(
    new ButtonBuilder({
      customId: `giftcodelist_status_all_${currentUsageFilter}_${page}`,
      label: 'Tất cả',
      style:
        currentStatusFilter === STATUS_FILTERS.ALL ? ButtonStyle.Primary : ButtonStyle.Secondary
    }),
    new ButtonBuilder({
      customId: `giftcodelist_status_active_${currentUsageFilter}_${page}`,
      label: 'Đang chạy',
      style:
        currentStatusFilter === STATUS_FILTERS.ACTIVE ? ButtonStyle.Primary : ButtonStyle.Secondary
    }),
    new ButtonBuilder({
      customId: `giftcodelist_status_inactive_${currentUsageFilter}_${page}`,
      label: 'Đã dừng',
      style:
        currentStatusFilter === STATUS_FILTERS.INACTIVE
          ? ButtonStyle.Primary
          : ButtonStyle.Secondary
    })
  );
}

/**
 * Create usage filter buttons
 */
function createUsageFilterButtons(currentStatusFilter, currentUsageFilter, page) {
  return new ActionRowBuilder().addComponents(
    new ButtonBuilder({
      customId: `giftcodelist_usage_all_${currentStatusFilter}_${page}`,
      label: 'Tất cả',
      style: currentUsageFilter === USAGE_FILTERS.ALL ? ButtonStyle.Primary : ButtonStyle.Secondary
    }),
    new ButtonBuilder({
      customId: `giftcodelist_usage_available_${currentStatusFilter}_${page}`,
      label: 'Chưa hết lượt',
      style:
        currentUsageFilter === USAGE_FILTERS.AVAILABLE ? ButtonStyle.Primary : ButtonStyle.Secondary
    }),
    new ButtonBuilder({
      customId: `giftcodelist_usage_exhausted_${currentStatusFilter}_${page}`,
      label: 'Đã hết lượt',
      style:
        currentUsageFilter === USAGE_FILTERS.EXHAUSTED ? ButtonStyle.Primary : ButtonStyle.Secondary
    })
  );
}

/**
 * Create navigation buttons
 */
function createNavigationButtons(statusFilter, usageFilter, currentPage, totalPages) {
  return new ActionRowBuilder().addComponents(
    new ButtonBuilder({
      customId: `giftcodelist_first_${statusFilter}_${usageFilter}_${currentPage}`,
      label: '⏪ Đầu',
      style: ButtonStyle.Secondary,
      disabled: currentPage <= 1
    }),
    new ButtonBuilder({
      customId: `giftcodelist_prev_${statusFilter}_${usageFilter}_${currentPage}`,
      label: '⬅️ Trước',
      style: ButtonStyle.Secondary,
      disabled: currentPage <= 1
    }),
    new ButtonBuilder({
      customId: `giftcodelist_next_${statusFilter}_${usageFilter}_${currentPage}`,
      label: 'Tiếp ➡️',
      style: ButtonStyle.Secondary,
      disabled: currentPage >= totalPages
    }),
    new ButtonBuilder({
      customId: `giftcodelist_last_${statusFilter}_${usageFilter}_${currentPage}`,
      label: 'Cuối ⏩',
      style: ButtonStyle.Secondary,
      disabled: currentPage >= totalPages
    })
  );
}

/**
 * Create giftcode list embed
 */
function createGiftcodeListEmbed(giftcodes, statusFilter, usageFilter, page, totalPages, total) {
  const fields = giftcodes.map(giftcode => {
    const statusEmoji = giftcode.isActive ? '🟢' : '🔴';
    const usageEmoji = giftcode.isExhausted ? '❌' : '✅';
    const createdDate = formatDate(giftcode.createdAt);

    return {
      name: `${statusEmoji} ${usageEmoji} ${giftcode.code}`,
      value:
        `**Coin:** ${giftcode.coinAmount.toLocaleString()} ${COIN_CONFIG.EMOJI_MIXX_COIN}\n` +
        `**Đã dùng:** ${giftcode.usedCount}/${giftcode.maxUses}\n` +
        `**Còn lại:** ${giftcode.remainingUses} lượt\n` +
        `**Trạng thái:** ${giftcode.isActive ? 'Đang chạy' : 'Đã dừng'}\n` +
        `**Tạo lúc:** ${createdDate}`,
      inline: false
    };
  });

  // Add summary info
  const activeCount = giftcodes.filter(gc => gc.isActive).length;
  const exhaustedCount = giftcodes.filter(gc => gc.isExhausted).length;

  const embed = createInfoEmbed({
    title: '📋 DANH SÁCH GIFTCODE',
    description:
      `**Trang ${page}/${totalPages}** | **Tổng cộng: ${total} giftcode**\n\n` +
      `**Bộ lọc trạng thái:** ${statusFilter === STATUS_FILTERS.ALL ? 'Tất cả' : statusFilter === STATUS_FILTERS.ACTIVE ? 'Đang chạy' : 'Đã dừng'}\n` +
      `**Bộ lọc lượt dùng:** ${usageFilter === USAGE_FILTERS.ALL ? 'Tất cả' : usageFilter === USAGE_FILTERS.AVAILABLE ? 'Chưa hết lượt' : 'Đã hết lượt'}\n\n` +
      `**Thống kê trang hiện tại:**\n` +
      `• Đang chạy: ${activeCount}\n` +
      `• Đã hết lượt: ${exhaustedCount}`,
    fields
  });

  return embed;
}

export default {
  name: 'giftcodelist',
  aliases: ['gclist', 'listgc'],
  description: 'Xem danh sách giftcode với bộ lọc (chỉ dành cho Quản trị viên)',

  async execute(message, args) {
    try {
      // Check admin permission
      if (!hasAdministratorPermission(message.member)) {
        const embed = createErrorEmbed({
          title: COIN_MESSAGES.PERMISSIONS.NO_PERMISSION.TITLE,
          description: COIN_MESSAGES.PERMISSIONS.NO_PERMISSION.DESCRIPTION('Quản trị viên')
        });
        return message.reply({ embeds: [embed] });
      }

      // Parse filters and page
      const statusFilter = parseStatusFilter(args);
      const usageFilter = parseUsageFilter(args);
      const page = parsePageNumber(args);

      if (page < 1) {
        const embed = createWarningEmbed(COIN_MESSAGES.GIFTCODE.LIST.INVALID_PAGE);
        return message.reply({ embeds: [embed] });
      }

      // Get giftcode list (admin sees all)
      const filters = {
        status: statusFilter,
        usage: usageFilter
      };

      const result = await giftcodeService.getFilteredList(filters, page, ITEMS_PER_PAGE);

      if (result.total === 0) {
        const embed = createWarningEmbed({
          title: COIN_MESSAGES.GIFTCODE.LIST.NO_GIFTCODES.TITLE,
          description: hasAdministratorPermission(message.member)
            ? COIN_MESSAGES.GIFTCODE.LIST.NO_GIFTCODES.DESCRIPTION_ADMIN
            : COIN_MESSAGES.GIFTCODE.LIST.NO_GIFTCODES.DESCRIPTION_USER
        });
        return message.reply({ embeds: [embed] });
      }

      // Validate page
      if (page > result.totalPages) {
        const embed = createWarningEmbed({
          title: COIN_MESSAGES.GIFTCODE.LIST.PAGE_NOT_FOUND.TITLE,
          description: COIN_MESSAGES.GIFTCODE.LIST.PAGE_NOT_FOUND.DESCRIPTION(result.totalPages)
        });
        return message.reply({ embeds: [embed] });
      }

      // Create embed and buttons
      const embed = createGiftcodeListEmbed(
        result.giftcodes,
        statusFilter,
        usageFilter,
        page,
        result.totalPages,
        result.total
      );

      const statusButtons = createStatusFilterButtons(statusFilter, usageFilter, page);
      const usageButtons = createUsageFilterButtons(statusFilter, usageFilter, page);
      const navButtons = createNavigationButtons(
        statusFilter,
        usageFilter,
        page,
        result.totalPages
      );

      await message.reply({
        embeds: [embed],
        components: [statusButtons, usageButtons, navButtons]
      });
    } catch (error) {
      logger.error('Lỗi lệnh giftcodelist', error, {
        module: 'GiftcodeListCommand',
        function: 'execute',
        user: message.author?.id
      });
      const errorEmbed = createErrorEmbed(COIN_MESSAGES.ERRORS.DATABASE_ERROR);
      await message.reply({ embeds: [errorEmbed] });
    }
  }
};
