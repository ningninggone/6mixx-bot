/**
 * Giftcode Handler
 * Handles UI interactions for giftcode system
 */

import { ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js';
import { giftcodeService } from './GiftcodeService.js';
import { createGiftcodeListEmbed } from './messages.js';
import { GIFTCODE_CONFIG } from './config.js';
import { logger } from '../../shared/utils/logger.js';

// Filter types (duplicated from command for handler use)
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
 * Giftcode Handler class for UI interactions
 */
class GiftcodeHandler {
  constructor() {
    // Map to store timeout IDs for auto-cancel
    this.giftcodeTimeouts = new Map();
  }

  /**
   * Handle giftcode-related interactions
   * @param {Interaction} interaction - Discord interaction
   * @returns {Promise<boolean>} - True if handled
   */
  async handleInteraction(interaction) {
    if (!interaction.isButton() && !interaction.isStringSelectMenu()) return false;

    const { customId } = interaction;

    try {
      // Handle giftcode list navigation and filtering
      if (customId.startsWith('giftcodelist_')) {
        return await this.handleGiftcodeListInteraction(interaction, customId);
      }

      return false;
    } catch (error) {
      // Silently ignore interaction errors (expired, already acknowledged, etc.)
      if (error.code === 10062 || error.code === 40060) {
        return false;
      }
      logger.error('Error handling giftcode interaction', error, {
        customId,
        userId: interaction.user?.id,
        module: 'GiftcodeHandler',
        function: 'handleInteraction'
      });

      return false;
    }
  }

  /**
   * Handle giftcode list interactions (pagination and filtering)
   * @param {Interaction} interaction - Discord interaction
   * @param {string} customId - Custom ID of the interaction
   * @returns {Promise<boolean>} - True if handled
   */
  async handleGiftcodeListInteraction(interaction, customId) {
    try {
      await interaction.deferUpdate();
    } catch (deferError) {
      logger.warn('Failed to defer update, interaction may be expired', {
        customId,
        userId: interaction.user?.id,
        error: deferError.message
      });
      return true;
    }

    try {
      // Parse customId: giftcodelist_[type]_[filter1]_[filter2]_[page]
      const parts = customId.split('_');
      const actionType = parts[1]; // 'first', 'prev', 'next', 'last', 'status', 'usage'
      const param1 = parts[2];
      const param2 = parts[3];
      const currentPage = parseInt(parts[4]) || 1;

      let statusFilter, usageFilter, newPage;

      if (actionType === 'status') {
        // Status filter change: giftcodelist_status_[newStatus]_[currentUsageFilter]_[page]
        statusFilter = param1;
        usageFilter = param2;
        newPage = currentPage;
      } else if (actionType === 'usage') {
        // Usage filter change: giftcodelist_usage_[newUsage]_[currentStatusFilter]_[page]
        usageFilter = param1;
        statusFilter = param2;
        newPage = currentPage;
      } else {
        // Navigation: giftcodelist_[action]_[currentStatusFilter]_[currentUsageFilter]_[currentPage]
        statusFilter = param1;
        usageFilter = param2;

        // Calculate new page
        switch (actionType) {
          case 'first':
            newPage = 1;
            break;
          case 'prev':
            newPage = Math.max(1, currentPage - 1);
            break;
          case 'next':
            newPage = currentPage + 1; // Will validate against actual totalPages
            break;
          case 'last':
            newPage = 100; // Will be set to actual totalPages
            break;
          default:
            return true;
        }
      }

      // Get filtered giftcode list
      const filters = {
        status: statusFilter,
        usage: usageFilter
      };

      const result = await giftcodeService.getFilteredList(filters, newPage, GIFTCODE_CONFIG.ITEMS_PER_PAGE);

      if (!result.success || result.total === 0) {
        await interaction.editReply({
          embeds: [{
            title: '❌ Lỗi',
            description: 'Không thể tải danh sách giftcode.',
            color: GIFTCODE_CONFIG.COLORS.ERROR
          }],
          components: []
        });
        return true;
      }

      // Validate page bounds
      if (newPage > result.totalPages) {
        newPage = result.totalPages;
      }

      // If page changed, re-fetch with correct page
      if (newPage !== result.currentPage && result.totalPages > 0) {
        const correctedResult = await giftcodeService.getFilteredList(filters, newPage, GIFTCODE_CONFIG.ITEMS_PER_PAGE);
        if (correctedResult.success) {
          Object.assign(result, correctedResult);
        }
      }

      // Create embed and buttons
      const embed = createGiftcodeListEmbed(
        result.giftcodes,
        statusFilter,
        usageFilter,
        result.currentPage,
        result.totalPages,
        result.total
      );

      const statusButtons = this.createStatusFilterButtons(statusFilter, usageFilter, result.currentPage);
      const usageButtons = this.createUsageFilterButtons(statusFilter, usageFilter, result.currentPage);
      const navButtons = this.createNavigationButtons(statusFilter, usageFilter, result.currentPage, result.totalPages);

      await interaction.editReply({
        embeds: [embed],
        components: [statusButtons, usageButtons, navButtons]
      });

      return true;
    } catch (error) {
      logger.error('Error handling giftcode list interaction', error, {
        customId,
        userId: interaction.user?.id,
        module: 'GiftcodeHandler',
        function: 'handleGiftcodeListInteraction'
      });

      try {
        await interaction.editReply({
          embeds: [{
            title: '❌ Lỗi',
            description: 'Có lỗi xảy ra khi xử lý yêu cầu.',
            color: GIFTCODE_CONFIG.COLORS.ERROR
          }],
          components: []
        });
      } catch (editError) {
        logger.error('Failed to edit reply after error', editError);
      }

      return true;
    }
  }

  /**
   * Create status filter buttons
   * @param {string} currentStatusFilter - Current status filter
   * @param {string} currentUsageFilter - Current usage filter
   * @param {number} page - Current page
   * @returns {ActionRowBuilder} Action row with buttons
   */
  createStatusFilterButtons(currentStatusFilter, currentUsageFilter, page) {
    return new ActionRowBuilder().addComponents(
      new ButtonBuilder({
        customId: `giftcodelist_status_all_${currentUsageFilter}_${page}`,
        label: 'Tất cả',
        style: currentStatusFilter === STATUS_FILTERS.ALL ? ButtonStyle.Primary : ButtonStyle.Secondary
      }),
      new ButtonBuilder({
        customId: `giftcodelist_status_active_${currentUsageFilter}_${page}`,
        label: 'Đang chạy',
        style: currentStatusFilter === STATUS_FILTERS.ACTIVE ? ButtonStyle.Primary : ButtonStyle.Secondary
      }),
      new ButtonBuilder({
        customId: `giftcodelist_status_inactive_${currentUsageFilter}_${page}`,
        label: 'Đã dừng',
        style: currentStatusFilter === STATUS_FILTERS.INACTIVE ? ButtonStyle.Primary : ButtonStyle.Secondary
      })
    );
  }

  /**
   * Create usage filter buttons
   * @param {string} currentStatusFilter - Current status filter
   * @param {string} currentUsageFilter - Current usage filter
   * @param {number} page - Current page
   * @returns {ActionRowBuilder} Action row with buttons
   */
  createUsageFilterButtons(currentStatusFilter, currentUsageFilter, page) {
    return new ActionRowBuilder().addComponents(
      new ButtonBuilder({
        customId: `giftcodelist_usage_all_${currentStatusFilter}_${page}`,
        label: 'Tất cả',
        style: currentUsageFilter === USAGE_FILTERS.ALL ? ButtonStyle.Primary : ButtonStyle.Secondary
      }),
      new ButtonBuilder({
        customId: `giftcodelist_usage_available_${currentStatusFilter}_${page}`,
        label: 'Chưa hết lượt',
        style: currentUsageFilter === USAGE_FILTERS.AVAILABLE ? ButtonStyle.Primary : ButtonStyle.Secondary
      }),
      new ButtonBuilder({
        customId: `giftcodelist_usage_exhausted_${currentStatusFilter}_${page}`,
        label: 'Đã hết lượt',
        style: currentUsageFilter === USAGE_FILTERS.EXHAUSTED ? ButtonStyle.Primary : ButtonStyle.Secondary
      })
    );
  }

  /**
   * Create navigation buttons
   * @param {string} statusFilter - Status filter
   * @param {string} usageFilter - Usage filter
   * @param {number} currentPage - Current page
   * @param {number} totalPages - Total pages
   * @returns {ActionRowBuilder} Action row with buttons
   */
  createNavigationButtons(statusFilter, usageFilter, currentPage, totalPages) {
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
}

export const giftcodeHandler = new GiftcodeHandler();
