/**
 * Balo Command - Xem balo và các sản phẩm đã sưu tập
 */

import { createErrorEmbed } from '../../../../utils/createEmbed.js';
import { createNavigationButtons } from '../../utils/uiHelpers.js';
import { createErrorEmbed as createStandardErrorEmbed } from '../../utils/errorHandler.js';
import { coinService } from '../../services/index.js';
import { ShopCategory } from '../../../../database/models/index.js';
import { logger } from '../../../../utils/logger.js';

import { getInventoryCategories, getInventoryProducts } from './inventoryService.js';
import {
  createInventoryEmbed,
  createInventorySubcategorySelect,
  createCategoriesOverviewEmbed,
  createEmptyBaloEmbed
} from './uiHelpers.js';

/**
 * Show balo categories overview
 * @param {Object} message - Discord message object
 */
async function showBaloCategories(message) {
  try {
    const userId = message.author.id;
    const categories = await getInventoryCategories(userId);

    if (categories.length === 0) {
      const balance = await coinService.getUserBalance(userId);
      const embed = createEmptyBaloEmbed(balance);
      return message.reply({ embeds: [embed] });
    }

    const embed = createCategoriesOverviewEmbed(categories);
    await message.reply({ embeds: [embed] });
  } catch (error) {
    logger.error('Balo categories error', error, {
      module: 'BaloCommand',
      function: 'showBaloCategories',
      user: message.author?.id
    });

    const embed = createErrorEmbed(createStandardErrorEmbed());
    await message.reply({ embeds: [embed] });
  }
}

/**
 * Show balo by category name
 * @param {Object} message - Discord message object
 * @param {string} categoryName - Category name
 */
async function showBaloByCategoryName(message, categoryName) {
  try {
    const userId = message.author.id;
    const user = message.author;
    const inventoryCategories = await getInventoryCategories(userId);

    // Find category by name (case insensitive) in user's inventory
    const category = inventoryCategories.find(
      cat => cat.name.toLowerCase() === categoryName.toLowerCase()
    );

    if (!category) {
      // Check if category exists in database (get all shop categories)
      const allCategories = await ShopCategory.find({}).select('name').lean();

      const categoryExistsInDB = allCategories.some(
        cat => cat.name.toLowerCase() === categoryName.toLowerCase()
      );

      let title, description;

      // Capitalize category name for display
      const displayCategoryName =
        categoryName.charAt(0).toUpperCase() + categoryName.slice(1).toLowerCase();

      if (categoryExistsInDB) {
        // Category exists in DB but user has no items in it
        title = 'Không có vật phẩm';
        description = `Có vẻ như bạn chưa có vật phẩm nào thuộc danh mục **${displayCategoryName}**.\n\n**Danh mục có sẵn:**\n${inventoryCategories.map(cat => `- ${cat.name}`).join('\n')}`;
      } else {
        // Category doesn't exist in database
        title = 'Không có vật phẩm';
        description = `Có vẻ như danh mục **${displayCategoryName}** không tồn tại.\n\n**Danh mục có sẵn:**\n${inventoryCategories.map(cat => `- ${cat.name}`).join('\n')}`;
      }

      const embed = createErrorEmbed({ title, description });
      return message.reply({ embeds: [embed] });
    }

    const subcategories = Array.from(category.subcategories.values());

    if (subcategories.length === 0) {
      const embed = createErrorEmbed({
        title: 'Danh mục trong',
        description: 'Không có danh mục con nào trong danh mục này!'
      });
      return message.reply({ embeds: [embed] });
    }

    const defaultSubcategory = subcategories[0];
    const { products, totalPages } = await getInventoryProducts(
      userId,
      defaultSubcategory.name,
      1,
      10 // COIN_CONFIG.SHOP_PRODUCTS_PER_PAGE
    );

    // Create embed and components
    const embed = createInventoryEmbed(
      products,
      category.name,
      defaultSubcategory.name,
      1,
      totalPages,
      user
    );
    const subcategorySelect = createInventorySubcategorySelect(
      subcategories,
      defaultSubcategory.name
    );

    // Only show navigation buttons if there are more than 5 products (multiple pages)
    const components =
      totalPages > 1
        ? [
            createNavigationButtons('balo', 1, totalPages, defaultSubcategory._id),
            subcategorySelect
          ]
        : [subcategorySelect];

    await message.reply({
      embeds: [embed],
      components: components
    });

    // Select menu and button interactions will be handled in interactionCreate.js

    logger.info('Balo command setup completed successfully', {
      module: 'BaloCommand',
      function: 'showBaloByCategoryName'
    });
  } catch (error) {
    logger.error('Balo by category name error', error, {
      module: 'BaloCommand',
      function: 'showBaloByCategoryName',
      user: message.author?.id
    });

    const embed = createErrorEmbed(createStandardErrorEmbed());
    await message.reply({ embeds: [embed] });
  }
}

/**
 * Main balo command execution
 * @param {Object} message - Discord message object
 * @param {Array} args - Command arguments
 */
async function executeBalo(message, args) {
  const categoryName = args[0]?.toLowerCase();

  if (!categoryName) {
    // Show overview without select menu
    await showBaloCategories(message);
  } else {
    // Show specific category by name
    await showBaloByCategoryName(message, categoryName);
  }
}

// Export functions needed for interaction handlers
export {
  getInventoryCategories,
  getInventoryProducts,
  createInventoryEmbed,
  createInventorySubcategorySelect
};

export default {
  name: 'balo',
  aliases: ['tui', 'inventory'],
  description: 'Xem balo và các sản phẩm bạn đã sưu tập',

  async execute(message, args) {
    try {
      logger.info('Balo command executed', {
        module: 'BaloCommand',
        function: 'execute',
        user: message.author?.id,
        args: args
      });

      await executeBalo(message, args);
    } catch (error) {
      logger.error('Balo command error', error, {
        module: 'BaloCommand',
        function: 'execute',
        user: message.author?.id,
        args: args
      });

      const embed = createErrorEmbed(createStandardErrorEmbed());
      await message.reply({ embeds: [embed] });
    }
  }
};
