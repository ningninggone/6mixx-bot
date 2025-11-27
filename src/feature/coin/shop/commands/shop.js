/**
 * Shop Command
 * Main command for displaying shop categories and products
 */

import { shopService } from '../ShopService.js';
import { createShopSubcategoryEmbed, createShopEmbed, getShopErrorEmbed } from '../messages.js';
import { shopHandler } from '../ShopHandler.js';
import { logger } from '../../../../shared/utils/logger.js';
import { SHOP_CONFIG } from '../config.js';

/**
 * Execute shop command
 * @param {Message} message - Discord message
 * @param {Array} args - Command arguments
 */
async function executeShopCommand(message, args) {
  try {
    const categoryName = args[0]?.toLowerCase();

    if (!categoryName) {
      // Show all categories overview
      await showShopCategories(message);
    } else {
      // Show specific category by name
      await showShopByCategoryName(message, categoryName);
    }

  } catch (error) {
    logger.error('Critical error in shop command', error, {
      userId: message.author?.id,
      categoryName: args[0],
      module: 'ShopCommand',
      function: 'executeShopCommand'
    });

    const errorEmbed = getShopErrorEmbed('DATABASE_ERROR');
    await message.reply({ embeds: [errorEmbed] }).catch(() => {});
  }
}

/**
 * Show shop categories overview (matching old format)
 * @param {Message} message - Discord message
 */
async function showShopCategories(message) {
  // Get shop categories
  const categoriesResult = await shopService.getCategories();
  if (!categoriesResult.success) {
    const errorEmbed = getShopErrorEmbed(categoriesResult.error);
    await message.reply({ embeds: [errorEmbed] });
    return;
  }

  const categories = categoriesResult.categories;

  if (categories.length === 0) {
    const errorEmbed = {
      title: 'Cửa hàng trống',
      description: 'Không có danh mục nào trong cửa hàng!',
      color: SHOP_CONFIG.COLORS.WARNING
    };
    await message.reply({ embeds: [errorEmbed] });
    return;
  }

  // Create fields for each category with their subcategories (optimized with Promise.all)
  const subcategoryPromises = categories.map(category =>
    shopService.getSubcategories(category._id)
  );

  const subcategoryResults = await Promise.all(subcategoryPromises);

  const fields = [];
  for (let i = 0; i < categories.length; i++) {
    const category = categories[i];
    const subcategoriesResult = subcategoryResults[i];
    let subcategoryList = '';

    if (!subcategoriesResult.success || subcategoriesResult.subcategories.length === 0) {
      subcategoryList = 'Không có danh mục con';
    } else {
      subcategoriesResult.subcategories.forEach((sub, index) => {
        subcategoryList += `${index + 1}. ${sub.name}\n`;
      });
    }

    fields.push({
      name: category.name,
      value: subcategoryList,
      inline: false
    });
  }

  const embed = {
    title: 'Cửa hàng MixxShop',
    description: 'Cách sử dụng: `.shop <tên danh mục>`\nVí dụ: `.shop merch`',
    fields: fields,
    color: SHOP_CONFIG.COLORS.PRIMARY, 
  };

  await message.reply({ embeds: [embed] });

  logger.info('Shop categories displayed successfully', {
    categoriesCount: categories.length,
    module: 'ShopCommand',
    function: 'showShopCategories'
  });
}

/**
 * Show shop by category name
 * @param {Message} message - Discord message
 * @param {string} categoryName - Category name
 */
async function showShopByCategoryName(message, categoryName) {
  const userId = message.author.id;

  // Get all categories first
  const categoriesResult = await shopService.getCategories();
  if (!categoriesResult.success) {
    const errorEmbed = getShopErrorEmbed(categoriesResult.error);
    await message.reply({ embeds: [errorEmbed] });
    return;
  }

  const categories = categoriesResult.categories;

  // Find category by name (case insensitive, exact match first, then partial)
  const category = categories.find(cat => cat.name.toLowerCase() === categoryName) ||
    categories.find(cat => cat.name.toLowerCase().includes(categoryName));

  if (!category) {
    const errorEmbed = {
      title: 'Cửa hàng MixxShop',
      description: `Không tìm thấy danh mục "${categoryName}".\n\n**Danh mục có sẵn:** ${categories.map(c => c.name).join(', ')}`,
      color: SHOP_CONFIG.COLORS.WARNING
    };
    await message.reply({ embeds: [errorEmbed] });
    return;
  }

  // Get subcategories for this category
  const subcategoriesResult = await shopService.getSubcategories(category._id);
  if (!subcategoriesResult.success) {
    const errorEmbed = getShopErrorEmbed(subcategoriesResult.error);
    await message.reply({ embeds: [errorEmbed] });
    return;
  }

  const subcategories = subcategoriesResult.subcategories;

  if (subcategories.length === 0) {
    const embed = createShopSubcategoryEmbed(category.name, [], 1, 1);
    await message.reply({ embeds: [embed] });
    return;
  }

  const defaultSubcategory = subcategories[0];
  const productsResult = await shopService.getProducts(defaultSubcategory._id, 1);

  if (!productsResult.success) {
    const errorEmbed = getShopErrorEmbed(productsResult.error);
    await message.reply({ embeds: [errorEmbed] });
    return;
  }

  const { products, totalPages } = productsResult.data;

  // Add versions to products if they have versions
  for (const product of products) {
        if (product.hasVersions) {
          const versionsResult = await shopService.getProductVersions(product._id);
          if (versionsResult.success) {
            product.versions = versionsResult.versions.map(v => v.versionName);
          }
        }
  }

  // Create embed using the old shop format
  const embed = createShopEmbed(products, category.name, defaultSubcategory.name, 1, totalPages);

  // Create subcategory select menu and navigation components (always show navigation, just disable when needed)
  const subcategorySelect = shopHandler.createSelectDropdown(subcategories, defaultSubcategory._id, {
    customId: 'shop_subcategory_select',
    placeholder: 'Chọn danh mục con'
  });
  const navigationButtons = shopHandler.createNavigationButtons(1, totalPages, 'shop', defaultSubcategory._id);

  const components = [...navigationButtons, ...subcategorySelect];

  await message.reply({
    embeds: [embed],
    components: components
  });

  logger.info('Shop category displayed successfully', {
    userId,
    categoryName: category.name,
    subcategoryName: defaultSubcategory.name,
    productsCount: products.length,
    module: 'ShopCommand',
    function: 'showShopByCategoryName'
  });
}

// Export command
export default {
  name: 'shop',
  aliases: ['cuahang', 'store'],
  description: 'Hiển thị cửa hàng MixxShop',
  usage: '!shop [danh mục]',

  execute: executeShopCommand
};
