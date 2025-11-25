/**
 * Balo Command
 * Command for displaying user's inventory/balo (matching old format)
 */

import { shopService } from '../ShopService.js';
import { getShopErrorEmbed } from '../messages.js';
import { logger } from '../../../../shared/utils/logger.js';
import { MIXXCOIN_EMOJI } from '../../../../shared/constants/emojis.js';

/**
 * Execute balo command
 * @param {Message} message - Discord message
 * @param {Array} args - Command arguments
 */
async function executeBaloCommand(message, args) {
  try {
    const userId = message.author.id;
    const categoryName = args[0]?.toLowerCase();

    if (!categoryName) {
      // Show overview of categories
      await showBaloCategories(message);
    } else {
      // Show specific category
      await showBaloByCategoryName(message, categoryName);
    }

  } catch (error) {
    logger.error('Critical error in balo command', error, {
      userId: message.author?.id,
      categoryName: args[0],
      module: 'BaloCommand',
      function: 'executeBaloCommand'
    });

    const errorEmbed = getShopErrorEmbed('DATABASE_ERROR');
    await message.reply({ embeds: [errorEmbed] }).catch(() => {});
  }
}

/**
 * Show balo categories overview
 * @param {Message} message - Discord message
 */
async function showBaloCategories(message) {
  // Get user's inventory categories
  const categoriesResult = await shopService.getInventoryCategories(userId);
  if (!categoriesResult.success) {
    const errorEmbed = getShopErrorEmbed(categoriesResult.error);
    await message.reply({ embeds: [errorEmbed] });
    return;
  }

  const categories = categoriesResult.categories;

  if (categories.length === 0) {
    // Get user balance for empty balo message
    const balanceResult = await shopService.getUserBalance(userId);
    const balance = balanceResult.success ? balanceResult.balance : 0;

    const embed = createEmptyBaloEmbed(balance);
    await message.reply({ embeds: [embed] });
    return;
  }

  // Create categories overview embed (matching old format)
  const embed = createCategoriesOverviewEmbed(categories);

  await message.reply({ embeds: [embed] });

  logger.info('Balo categories displayed successfully', {
    categoriesCount: categories.length,
    totalItems: categories.reduce((sum, cat) => sum + cat.totalItems, 0),
    module: 'BaloCommand',
    function: 'showBaloCategories'
  });
}

/**
 * Show balo by category name
 * @param {Message} message - Discord message
 * @param {string} categoryName - Category name
 */
async function showBaloByCategoryName(message, categoryName) {
  const userId = message.author.id;

  // Get user's inventory categories
  const categoriesResult = await shopService.getInventoryCategories(userId);
  if (!categoriesResult.success) {
    const errorEmbed = getShopErrorEmbed(categoriesResult.error);
    await message.reply({ embeds: [errorEmbed] });
    return;
  }

  const categories = categoriesResult.categories;

  // Find category by name (case insensitive)
  const category = categories.find(cat =>
    cat.name.toLowerCase() === categoryName ||
    cat.name.toLowerCase().includes(categoryName)
  );

  if (!category) {
    // Capitalize category name for display
    const displayCategoryName = categoryName.charAt(0).toUpperCase() + categoryName.slice(1).toLowerCase();

    const embed = {
      title: 'Không có vật phẩm',
      description: `Có vẻ như bạn chưa có vật phẩm nào thuộc danh mục **${displayCategoryName}**.\n\n**Danh mục có sẵn:**\n${categories.map(cat => `- ${cat.name}`).join('\n')}`,
      color: 0xFFA500
    };

    await message.reply({ embeds: [embed] });
    return;
  }

  // For now, show first page of items in this category
  // TODO: Implement pagination and subcategory selection
  const inventoryResult = await shopService.getInventoryByCategory(userId, category._id, 1);

  if (!inventoryResult.success) {
    const errorEmbed = getShopErrorEmbed(inventoryResult.error);
    await message.reply({ embeds: [errorEmbed] });
    return;
  }

  const { items, totalPages } = inventoryResult.data;

  // Create inventory embed (matching old format)
  const embed = createInventoryEmbed(items, category.name, 'Sản phẩm', 1, totalPages);

  await message.reply({ embeds: [embed] });

  logger.info('Balo category displayed successfully', {
    userId,
    categoryName: category.name,
    itemsCount: items.length,
    module: 'BaloCommand',
    function: 'showBaloByCategoryName'
  });
}

/**
 * Create categories overview embed (matching old format)
 * @param {Array} categories - Inventory categories
 * @returns {Object} Embed data
 */
function createCategoriesOverviewEmbed(categories) {
  return {
    title: '🎒 Balo của bạn',
    description: 'Chọn danh mục để xem sản phẩm trong balo:',
    fields: categories.map(category => ({
      name: `${category.name}`,
      value: `📦 ${category.totalItems} sản phẩm\n💰 Tổng giá trị: ${category.totalValue.toLocaleString()} ${MIXXCOIN_EMOJI}`,
      inline: true
    })),
    color: 0x0099FF
  };
}

/**
 * Create empty balo embed (matching old format)
 * @param {number} balance - User balance
 * @returns {Object} Embed data
 */
function createEmptyBaloEmbed(balance) {
  return {
    title: '🎒 Balo trống',
    description: `Bạn chưa có sản phẩm nào trong balo!\n\n💰 Số dư hiện tại: **${balance.toLocaleString()}** ${MIXXCOIN_EMOJI}\n\nSử dụng lệnh \`.shop\` để mua sản phẩm.`,
    color: 0xFFA500
  };
}

/**
 * Create inventory embed (matching old format)
 * @param {Array} items - Inventory items
 * @param {string} categoryName - Category name
 * @param {string} subcategoryName - Subcategory name
 * @param {number} currentPage - Current page
 * @param {number} totalPages - Total pages
 * @returns {Object} Embed data
 */
function createInventoryEmbed(items, categoryName, subcategoryName, currentPage, totalPages) {
  const fields = items.map((item, index) => {
    const productNumber = (currentPage - 1) * 5 + index + 1;

    let value = `- Mã sản phẩm: **${item.productCode || 'N/A'}**\n`;
    value += `- Số lượng: **${item.quantity}**\n`;
    value += `- Tổng giá trị: **${(item.totalCost || 0).toLocaleString()}** ${MIXXCOIN_EMOJI}\n`;
    value += `- Thu nhập hàng ngày: **${(item.totalCost * 0.01 || 0).toLocaleString()}** ${MIXXCOIN_EMOJI}`;

    return {
      name: `${productNumber}. ${item.productName}`,
      value: value,
      inline: false
    };
  });

  return {
    title: `🎒 ${categoryName} - ${subcategoryName}`,
    fields: fields,
    footer: {
      text: `Trang ${currentPage}/${totalPages}`
    },
    color: 0x0099FF,
    timestamp: new Date()
  };
}

// Export command
export default {
  name: 'balo',
  aliases: ['inventory', 'inv'],
  description: 'Hiển thị balo/inventory của bạn',
  usage: '!balo [danh mục]',

  execute: executeBaloCommand
};
