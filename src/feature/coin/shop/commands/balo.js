/**
 * Balo Command
 * Command for displaying user's inventory/balo
 */

import { shopService } from '../ShopService.js';
import { shopHandler } from '../ShopHandler.js';
import {
  createInventoryProductEmbed,
  createEmptyBaloEmbed,
  getShopErrorEmbed
} from '../messages.js';
import { logger } from '../../../../shared/utils/logger.js';

/**
 * Execute balo command
 * @param {Message} message - Discord message
 * @param {Array} args - Command arguments
 */
async function executeBaloCommand(message, args) {
  try {
    const categoryName = args[0]?.toLowerCase();

    if (categoryName) {
      // Show specific category
      await showBaloByCategoryName(message, categoryName);
    } else {
      // Show categories overview
      await showBaloCategories(message);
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
  const userId = message.author.id;

  // Get user's inventory categories with detailed subcategories
  const result = await shopService.getInventoryCategoriesWithSubcategories(userId);

  if (!result.success) {
    const errorEmbed = getShopErrorEmbed('DATABASE_ERROR');
    await message.reply({ embeds: [errorEmbed] });
    return;
  }

  if (result.categories.length === 0) {
    // No inventory - show empty balo
    const balanceResult = await shopService.getUserBalance(userId);
    const balance = balanceResult.success ? balanceResult.balance : 0;

    const embed = createEmptyBaloEmbed(balance);
    await message.reply({ embeds: [embed] });

    logger.info('Empty balo displayed', {
      userId,
      balance,
      module: 'BaloCommand',
      function: 'showBaloCategories'
    });
    return;
  }

  // Show inventory categories with detailed subcategories
  const fields = result.categories.map(category => {
    const subcategoryLines = category.subcategories
      .sort((a, b) => a.position - b.position)
      .map((subcat, index) => `${index + 1}. ${subcat.name} (${subcat.productCount} sản phẩm)`);

    return {
      name: category.name,
      value: subcategoryLines.join('\n'),
      inline: false
    };
  });

  const embed = {
    title: 'Balo của bạn',
    description: 'Cách sử dụng: `.balo <tên danh mục>`\nVí dụ: `.balo merch`',
    fields: fields,
    color: 0x0099FF
  };

  await message.reply({ embeds: [embed] });

  logger.info('Balo categories displayed', {
    userId,
    categoryCount: result.categories.length,
    totalProducts: result.categories.reduce((sum, cat) => sum + cat.subcategories.reduce((subSum, sub) => subSum + sub.productCount, 0), 0),
    module: 'BaloCommand',
    function: 'showBaloCategories'
  });
}

/**
 * Show balo by category name
 * @param {Message} message - Discord message
 * @param {string} categoryName - Category name to show
 */
async function showBaloByCategoryName(message, categoryName) {
  const userId = message.author.id;

  // Get all categories to find the matching one
  const categoriesResult = await shopService.getCategories();
  if (!categoriesResult.success) {
    const errorEmbed = getShopErrorEmbed('DATABASE_ERROR');
    await message.reply({ embeds: [errorEmbed] });
    return;
  }

  // Find category by name (case insensitive)
  const category = categoriesResult.categories.find(cat =>
    cat.name.toLowerCase() === categoryName.toLowerCase()
  );

  if (!category) {
    const errorEmbed = getShopErrorEmbed('DATABASE_ERROR');
    await message.reply({ embeds: [errorEmbed] });
    return;
  }

  // Get all user's inventory categories with subcategories
  const inventoryResult = await shopService.getInventoryCategoriesWithSubcategories(userId);

  if (!inventoryResult.success) {
    const errorEmbed = getShopErrorEmbed('DATABASE_ERROR');
    await message.reply({ embeds: [errorEmbed] });
    return;
  }

  // Find the specific category
  const inventoryCategory = inventoryResult.categories.find(cat =>
    cat.name.toLowerCase() === categoryName.toLowerCase()
  );

  if (!inventoryCategory || inventoryCategory.subcategories.length === 0) {
    // No products in this category
    const balanceResult = await shopService.getUserBalance(userId);
    const balance = balanceResult.success ? balanceResult.balance : 0;

    const embed = createEmptyBaloEmbed(balance);
    await message.reply({ embeds: [embed] });

    logger.info('Empty balo category displayed', {
      userId,
      categoryName,
      balance,
      module: 'BaloCommand',
      function: 'showBaloByCategoryName'
    });
    return;
  }

  // Show products directly like shop command
  // Get all products from this category (across all subcategories)
  const productsResult = await shopService.getInventoryProductsByCategory(userId, category._id, 1);

  if (!productsResult.success || productsResult.data.products.length === 0) {
    // No products in this category
    const balanceResult = await shopService.getUserBalance(userId);
    const balance = balanceResult.success ? balanceResult.balance : 0;
    const embed = createEmptyBaloEmbed(balance);
    await message.reply({ embeds: [embed] });
    return;
  }

  const { products, totalPages } = productsResult.data;

  // Create embed like shop command
  const embedData = createInventoryProductEmbed(category.name, products, 1, totalPages);

  // Always show navigation buttons (disable when not applicable)
  const navigationButtons = shopHandler.createInventoryNavigationButtons(1, totalPages);

  // Set default subcategory (first one with products or first one)
  const defaultSubcategory = inventoryCategory.subcategories.find(sub => sub.productCount > 0) || inventoryCategory.subcategories[0];
  const subcategorySelect = shopHandler.createInventorySubcategorySelect(inventoryCategory.subcategories, defaultSubcategory?._id?.toString());

  console.log('DEBUG raw components:', {
    navigationButtons,
    subcategorySelect,
    navType: typeof navigationButtons[0],
    selectType: typeof subcategorySelect[0]
  });

  // Combine components, filter out empty arrays and invalid objects
  const components = [...navigationButtons, ...subcategorySelect].filter(comp =>
    comp && comp.components && comp.components.length > 0
  );

  console.log('DEBUG balo components:', {
    navigationButtonsLength: navigationButtons.length,
    subcategorySelectLength: subcategorySelect.length,
    combinedComponentsLength: components.length,
    components: components.map(c => c.components?.[0]?.data?.custom_id)
  });

  await message.reply({
    embeds: [embedData],
    components: components
  });

  logger.info('Balo category products displayed', {
    userId,
    categoryName,
    productCount: products.length,
    totalPages,
    module: 'BaloCommand',
    function: 'showBaloByCategoryName'
  });
}

/**
 * Show balo subcategory products
 * @param {Message} message - Discord message
 * @param {string} categoryName - Category name
 * @param {Object} subcategory - Subcategory object
 */
async function showBaloSubcategory(message, categoryName, subcategory) {
  const userId = message.author.id;

  console.log('DEBUG showBaloSubcategory:', {
    subcategoryId: subcategory._id,
    subcategoryName: subcategory.name,
    userId
  });

  // Get products in this subcategory
  const productsResult = await shopService.getInventoryProducts(userId, subcategory._id, 1);

  if (!productsResult.success) {
    const errorEmbed = getShopErrorEmbed('DATABASE_ERROR');
    await message.reply({ embeds: [errorEmbed] });
    return;
  }

  const embedData = createInventoryProductEmbed(categoryName, productsResult.data.products, 1, 1);
  const navigationButtons = shopHandler.createInventoryNavigationButtons(1, 1);

  await message.reply({
    embeds: [embedData],
    components: [...navigationButtons]
  });

  logger.info('Balo products displayed', {
    userId,
    categoryName,
    subcategoryName: subcategory.name,
    productCount: productsResult.data.products.length,
    totalQuantity: productsResult.data.products.reduce((sum, prod) => sum + prod.totalQuantity, 0),
    module: 'BaloCommand',
    function: 'showBaloSubcategory'
  });
}



// Export command
export default {
  name: 'balo',
  aliases: ['inventory', 'inv'],
  description: 'Hiển thị balo/inventory của bạn',
  usage: '!balo [danh mục]',

  execute: executeBaloCommand
};
