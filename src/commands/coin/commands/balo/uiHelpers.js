/**
 * Balo UI Helpers
 * Embed creators and UI components for balo command
 */

import { createInfoEmbed } from '../../../../utils/createEmbed.js';
import { COIN_CONFIG } from '../../utils/config.js';
import {
  ActionRowBuilder,
  StringSelectMenuBuilder,
  StringSelectMenuOptionBuilder
} from 'discord.js';

/**
 * Create inventory embed
 * @param {Array} products - Array of products
 * @param {string} categoryName - Category name
 * @param {string} subcategoryName - Subcategory name
 * @param {number} currentPage - Current page
 * @param {number} totalPages - Total pages
 * @param {Object} user - Discord user object
 * @returns {Object} Discord embed object
 */
export function createInventoryEmbed(
  products,
  categoryName,
  subcategoryName,
  currentPage,
  totalPages,
  user
) {
  const fields = products.map((product, index) => {
    // Calculate product number based on current page and position
    const itemsPerPage = COIN_CONFIG.SHOP_PRODUCTS_PER_PAGE;
    const productNumber = (currentPage - 1) * itemsPerPage + index + 1;

    let value = `- Mã sản phẩm: **${product.productCode || 'N/A'}**\n`;
    value += `- Số lượng: **${product.totalQuantity || 0}**\n`;
    value += `- Tổng giá trị: **${(product.totalPrice || 0).toLocaleString()}** ${COIN_CONFIG.EMOJI_MIXX_COIN}\n`;
    value += `- Thu nhập hàng ngày: **${(product.totalDailyIncome || 0).toLocaleString()}** ${COIN_CONFIG.EMOJI_MIXX_COIN}\n`;

    if (product.versions && product.versions.length > 0) {
      value += '- Các phiên bản:';
      product.versions.forEach(([versionName, quantity]) => {
        value += `\n★ *${versionName}* (x${quantity})`;
      });
    }

    return {
      name: `${productNumber}. ${product.productName}`,
      value: value,
      inline: false
    };
  });

  return createInfoEmbed({
    title: `Balo của ${user.username} - ${categoryName}`,
    fields: fields,
    footer: {
      text: `Trang ${currentPage}/${totalPages}`
    },
    hasTimestamp: true,
    color: '#FF6B9D' // Custom color for balo
  });
}

/**
 * Create subcategory select menu
 * @param {Array} subcategories - Array of subcategories
 * @param {string} selectedSubcategoryName - Currently selected subcategory
 * @returns {ActionRowBuilder} Discord ActionRow with select menu
 */
export function createInventorySubcategorySelect(subcategories, selectedSubcategoryName = null) {
  const options = subcategories.map(sub => {
    // Truncate name if too long for select option (max 100 chars)
    const label = sub.name.length > 100 ? sub.name.substring(0, 97) + '...' : sub.name;
    const value = sub.name; // Use name as value since inventory subcategories don't have _id
    const isSelected = selectedSubcategoryName && value === selectedSubcategoryName;

    const option = new StringSelectMenuOptionBuilder().setLabel(label).setValue(value);

    if (isSelected) {
      option.setDefault(true);
    }

    return option;
  });

  const select = new StringSelectMenuBuilder()
    .setCustomId('balo_subcategory_select')
    .setPlaceholder('Chọn danh mục con')
    .addOptions(options);

  return new ActionRowBuilder().addComponents(select);
}

/**
 * Create categories overview embed
 * @param {Array} categories - Array of categories
 * @returns {Object} Discord embed object
 */
export function createCategoriesOverviewEmbed(categories) {
  const fields = categories.map(category => ({
    name: category.name,
    value:
      category.subcategories.length > 0
        ? category.subcategories.map(sub => `• ${sub.name}`).join('\n')
        : 'Không có danh mục con',
    inline: false
  }));

  return createInfoEmbed({
    title: 'Balo của bạn',
    description:
      'Vui lòng lựa chọn danh mục để xem các sản phẩm hiện có\n\n**Cách sử dụng:**\n`.balo <tên danh mục>`\n\n**Ví dụ:**\n`.balo album`\n`.balo merch`\n`.balo fanlight`',
    fields: fields,
    hasTimestamp: true,
    color: '#FF6B9D'
  });
}

/**
 * Create empty balo embed
 * @param {number} balance - User balance
 * @returns {Object} Discord embed object
 */
export function createEmptyBaloEmbed(balance) {
  return createInfoEmbed({
    title: 'Balo trong',
    description: `Bạn chưa sở hữu sản phẩm nào trong cửa hàng!\n\nSố dư hiện tại: **${balance.toLocaleString()}** ${COIN_CONFIG.EMOJI_MIXX_COIN}`,
    fields: [
      {
        name: 'Mẹo',
        value: 'Sử dụng lệnh `.shop` để xem và mua sản phẩm!',
        inline: false
      }
    ]
  });
}
