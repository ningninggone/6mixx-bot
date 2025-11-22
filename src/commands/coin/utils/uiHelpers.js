/**
 * UI Helpers - Reusable UI Components
 * Navigation buttons, embeds, and common UI patterns
 */

import { ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js';
import { COIN_MESSAGES } from './messages.js';

/**
 * Create standard navigation buttons (First, Prev, Next, Last)
 * @param {string} prefix - Button prefix (e.g., 'balo', 'shop', 'coinlb')
 * @param {number} currentPage - Current page number
 * @param {number} totalPages - Total pages
 * @param {string|number} id - Unique identifier (subcategoryId, filter, etc.)
 * @param {object} extraParams - Additional parameters for customId
 * @returns {ActionRowBuilder} Discord ActionRow with navigation buttons
 */
export const createNavigationButtons = (prefix, currentPage, totalPages, id = '') => {
  const customIdBase = `${prefix}_${id}`.replace(/^_/, '').replace(/_$/, '');

  return new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId(`${customIdBase}_first`)
      .setLabel(COIN_MESSAGES.BUTTON_LABELS.FIRST)
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(currentPage === 1),

    new ButtonBuilder()
      .setCustomId(`${customIdBase}_prev`)
      .setLabel(COIN_MESSAGES.BUTTON_LABELS.PREV)
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(currentPage === 1),

    new ButtonBuilder()
      .setCustomId(`${customIdBase}_next`)
      .setLabel(COIN_MESSAGES.BUTTON_LABELS.NEXT)
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(currentPage >= totalPages),

    new ButtonBuilder()
      .setCustomId(`${customIdBase}_last`)
      .setLabel(COIN_MESSAGES.BUTTON_LABELS.LAST)
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(currentPage >= totalPages)
  );
};

/**
 * Create pagination info footer text
 * @param {number} currentPage - Current page
 * @param {number} totalPages - Total pages
 * @param {number} totalItems - Total items (optional)
 * @returns {string} Formatted footer text
 */
export const createPaginationFooter = (currentPage, totalPages, totalItems = null) => {
  let footer = `Trang ${currentPage}/${totalPages}`;
  if (totalItems !== null) {
    footer += ` | Tổng: ${totalItems.toLocaleString()} mục`;
  }
  return footer;
};

/**
 * Create standard embed with pagination footer
 * @param {object} embedData - Embed data (title, description, fields)
 * @param {number} currentPage - Current page
 * @param {number} totalPages - Total pages
 * @param {number} totalItems - Total items (optional)
 * @returns {object} Discord embed object
 */
export const createPaginatedEmbed = (embedData, currentPage, totalPages, totalItems = null) => ({
  ...embedData,
  footer: {
    text: createPaginationFooter(currentPage, totalPages, totalItems)
  },
  timestamp: new Date()
});

/**
 * Create filter buttons for transaction logs
 * @param {string} currentFilter - Current filter ('all', 'incoming', 'outgoing')
 * @param {string} targetUserId - Target user ID
 * @returns {ActionRowBuilder} Discord ActionRow with filter buttons
 */
export const createFilterButtons = (currentFilter, targetUserId) => {
  return new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId(`coinlog_filter_all_${targetUserId}`)
      .setLabel('Tất cả')
      .setStyle(currentFilter === 'all' ? ButtonStyle.Primary : ButtonStyle.Secondary),

    new ButtonBuilder()
      .setCustomId(`coinlog_filter_incoming_${targetUserId}`)
      .setLabel('Nhận vào')
      .setStyle(currentFilter === 'incoming' ? ButtonStyle.Primary : ButtonStyle.Secondary),

    new ButtonBuilder()
      .setCustomId(`coinlog_filter_outgoing_${targetUserId}`)
      .setLabel('Chuyển đi')
      .setStyle(currentFilter === 'outgoing' ? ButtonStyle.Primary : ButtonStyle.Secondary)
  );
};

/**
 * Create status filter buttons for giftcode list
 * @param {string} currentStatus - Current status filter ('all', 'active', 'inactive')
 * @param {string} currentUsage - Current usage filter ('all', 'available', 'exhausted')
 * @param {number} page - Current page
 * @returns {ActionRowBuilder} Discord ActionRow with status filter buttons
 */
export const createStatusFilterButtons = (currentStatus, currentUsage, page) => {
  return new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId(`giftcodelist_status_all_${currentUsage}_${page}`)
      .setLabel('Tất cả')
      .setStyle(currentStatus === 'all' ? ButtonStyle.Primary : ButtonStyle.Secondary),

    new ButtonBuilder()
      .setCustomId(`giftcodelist_status_active_${currentUsage}_${page}`)
      .setLabel('Đang chạy')
      .setStyle(currentStatus === 'active' ? ButtonStyle.Primary : ButtonStyle.Secondary),

    new ButtonBuilder()
      .setCustomId(`giftcodelist_status_inactive_${currentUsage}_${page}`)
      .setLabel('Đã dừng')
      .setStyle(currentStatus === 'inactive' ? ButtonStyle.Primary : ButtonStyle.Secondary)
  );
};

/**
 * Create usage filter buttons for giftcode list
 * @param {string} currentStatus - Current status filter
 * @param {string} currentUsage - Current usage filter
 * @param {number} page - Current page
 * @returns {ActionRowBuilder} Discord ActionRow with usage filter buttons
 */
export const createUsageFilterButtons = (currentStatus, currentUsage, page) => {
  return new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId(`giftcodelist_usage_all_${currentStatus}_${page}`)
      .setLabel('Tất cả')
      .setStyle(currentUsage === 'all' ? ButtonStyle.Primary : ButtonStyle.Secondary),

    new ButtonBuilder()
      .setCustomId(`giftcodelist_usage_available_${currentStatus}_${page}`)
      .setLabel('Chưa hết lượt')
      .setStyle(currentUsage === 'available' ? ButtonStyle.Primary : ButtonStyle.Secondary),

    new ButtonBuilder()
      .setCustomId(`giftcodelist_usage_exhausted_${currentStatus}_${page}`)
      .setLabel('Đã hết lượt')
      .setStyle(currentUsage === 'exhausted' ? ButtonStyle.Primary : ButtonStyle.Secondary)
  );
};

/**
 * Create type switch buttons (VIP/Coin leaderboard)
 * @param {string} currentType - Current type ('vip' or 'coins')
 * @param {number} page - Current page
 * @returns {ActionRowBuilder} Discord ActionRow with type switch buttons
 */
export const createTypeSwitchButtons = (currentType, page) => {
  return new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId(`coinlb_type_vip_${page}`)
      .setLabel('VIP')
      .setStyle(currentType === 'vip' ? ButtonStyle.Primary : ButtonStyle.Secondary),

    new ButtonBuilder()
      .setCustomId(`coinlb_type_coins_${page}`)
      .setLabel('MixxCoin')
      .setStyle(currentType === 'coins' ? ButtonStyle.Primary : ButtonStyle.Secondary)
  );
};
