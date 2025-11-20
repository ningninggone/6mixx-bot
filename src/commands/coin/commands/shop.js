import {
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  StringSelectMenuBuilder,
  StringSelectMenuOptionBuilder
} from 'discord.js';

import { ShopCategory } from '../../../database/models/ShopCategory.js';
import { ShopSubcategory } from '../../../database/models/ShopSubcategory.js';
import { ShopProduct } from '../../../database/models/ShopProduct.js';
import { ShopProductVersion } from '../../../database/models/ShopProductVersion.js';
import { MESSAGES } from '../../../commands/confession/utils/messages.js';
import { logger } from '../../../utils/logger.js';
import { shopCache } from '../../../utils/shopCache.js';
import { COIN_CONFIG } from '../utils/config.js';

/**
 * Get all categories
 */
async function getCategories() {
  const cacheKey = 'shop_categories';
  let categories = shopCache.get(cacheKey);

  if (!categories) {
    categories = await ShopCategory.find({}).sort({ position: 1, name: 1 });
    shopCache.set(cacheKey, categories);
    console.log(`[CACHE] Cached ${categories.length} categories`);
  } else {
    console.log(`[CACHE] Retrieved ${categories.length} categories from cache`);
  }

  return categories;
}

/**
 * Get subcategories by category ID
 */
async function getSubcategories(categoryId) {
  const cacheKey = `shop_subcategories_${categoryId}`;
  let subcategories = shopCache.get(cacheKey);

  if (!subcategories) {
    subcategories = await ShopSubcategory.find({ categoryId }).sort({ position: 1, name: 1 });
    shopCache.set(cacheKey, subcategories);
    console.log(`[CACHE] Cached ${subcategories.length} subcategories for category ${categoryId}`);
  } else {
    console.log(`[CACHE] Retrieved ${subcategories.length} subcategories from cache`);
  }

  return subcategories;
}

/**
 * Get products by subcategory ID with pagination
 */
async function getProducts(subcategoryId, page = 1, limit = COIN_CONFIG.SHOP_PRODUCTS_PER_PAGE) {
  const cacheKey = `shop_products_${subcategoryId}_${page}_${limit}`;
  let result = shopCache.get(cacheKey);

  if (!result) {
    const skip = (page - 1) * limit;
    const products = await ShopProduct.find({ subcategoryId })
      .sort({ name: 1 })
      .skip(skip)
      .limit(limit)
      .populate('subcategoryId', 'name');

    // Populate versions for each product that has versions
    for (const product of products) {
      if (product.hasVersions) {
        const versions = await ShopProductVersion.find({ productId: product._id }).sort({
          versionName: 1
        });
        product.versions = versions.map(v => v.versionName);
      }
    }

    const total = await ShopProduct.countDocuments({ subcategoryId });
    const totalPages = Math.ceil(total / limit);

    result = { products, totalPages, total };
    shopCache.set(cacheKey, result);
    console.log(`[CACHE] Cached products page ${page} for subcategory ${subcategoryId}`);
  } else {
    console.log(`[CACHE] Retrieved cached products page ${page} for subcategory ${subcategoryId}`);
  }

  return result;
}

/**
 * Create shop embed
 */
function createShopEmbed(products, categoryName, subcategoryName, currentPage, totalPages) {
  const embed = new EmbedBuilder()
    .setTitle(`Cửa hàng MixxShop - ${categoryName}`)
    .setColor('#FF6B9D')
    .setFooter({
      text: `Trang ${currentPage}/${totalPages}`
    })
    .setTimestamp();

  // Add product fields
  products.forEach((product, index) => {
    // Calculate product number based on current page and position
    // Assuming 5 products per page, calculate the sequential number
    const itemsPerPage = 5; // This matches the limit used in getProducts calls
    const productNumber = (currentPage - 1) * itemsPerPage + index + 1;

    let value = `- Mã sản phẩm: **${product.code || 'N/A'}**\n`;
    value += `- Giá sản phẩm: **${product.price.toLocaleString()}** <a:mixx_coin:1437095176362397821>\n`;
    value += `- Tiền nhận hàng ngày: **${product.dailyIncome.toLocaleString()}** <a:mixx_coin:1437095176362397821>`;

    if (product.hasVersions && product.versions && product.versions.length > 0) {
      value += '\n- Các phiên bản (nhận ngẫu nhiên):';
      product.versions.forEach(version => {
        value += `\n★ *${version}*`;
      });
    }

    embed.addFields({
      name: `${productNumber}. ${product.name}`,
      value: value,
      inline: false
    });
  });

  return embed;
}

/**
 * Create navigation buttons
 */
function createNavigationButtons(currentPage, totalPages, subcategoryId) {
  return new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId(`shop_first_${subcategoryId}`)
      .setLabel(MESSAGES.BUTTON_LABELS.FIRST)
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(currentPage === 1),

    new ButtonBuilder()
      .setCustomId(`shop_prev_${subcategoryId}`)
      .setLabel(MESSAGES.BUTTON_LABELS.PREV)
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(currentPage === 1),

    new ButtonBuilder()
      .setCustomId(`shop_next_${subcategoryId}`)
      .setLabel(MESSAGES.BUTTON_LABELS.NEXT)
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(currentPage === totalPages),

    new ButtonBuilder()
      .setCustomId(`shop_last_${subcategoryId}`)
      .setLabel(MESSAGES.BUTTON_LABELS.LAST)
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(currentPage === totalPages)
  );
}

// Category select removed - now using command args instead
// function createCategorySelect(categories, selectedCategoryId) {
//   const options = categories.map(cat => ({
//     label: cat.name,
//     value: cat._id.toString(),
//     default: cat._id.toString() === selectedCategoryId
//   }));

//   return new ActionRowBuilder().addComponents(
//     new StringSelectMenuBuilder()
//       .setCustomId('shop_category_select')
//       .setPlaceholder('Chọn danh mục')
//       .addOptions(options)
//   );
// }

/**
 * Create subcategory select menu
 */
function createSubcategorySelect(subcategories, selectedSubcategoryId = null) {
  const options = subcategories.map(sub => {
    // Truncate name if too long for select option (max 100 chars)
    const label = sub.name.length > 100 ? sub.name.substring(0, 97) + '...' : sub.name;
    const value = sub._id.toString();
    const isSelected = selectedSubcategoryId && value === selectedSubcategoryId.toString();

    const option = new StringSelectMenuOptionBuilder().setLabel(label).setValue(value);

    if (isSelected) {
      option.setDefault(true);
    }

    return option;
  });

  const select = new StringSelectMenuBuilder()
    .setCustomId('shop_subcategory_select')
    .setPlaceholder('Chọn danh mục con')
    .addOptions(options);

  return new ActionRowBuilder().addComponents(select);
}

/**
 * Show shop categories overview
 */
async function showShopCategories(message) {
  try {
    const categories = await getCategories();

    if (categories.length === 0) {
      const embed = new EmbedBuilder()
        .setColor('#FF0000')
        .setDescription('❌ Không có danh mục nào trong cửa hàng!');
      return message.reply({ embeds: [embed] });
    }

    // Create embed showing all categories and their subcategories
    const embed = new EmbedBuilder()
      .setTitle('Cửa hàng MixxShop')
      .setDescription(
        'Vui lòng lựa chọn danh mục để xem các sản phẩm hiện có\n\n**Cách sử dụng:**\n`.shop <tên danh mục>`\n\n**Ví dụ:**\n`.shop album`\n`.shop merch`\n`.shop fanlight`'
      )
      .setColor('#FF6B9D')
      .setTimestamp();

    // Add fields for each category with their subcategories
    for (const category of categories) {
      const subcategories = await getSubcategories(category._id);
      let subcategoryList = '';

      if (subcategories.length === 0) {
        subcategoryList = 'Không có danh mục con';
      } else {
        subcategories.forEach((sub, index) => {
          subcategoryList += `${index + 1}. ${sub.name}\n`;
        });
      }

      embed.addFields({
        name: category.name,
        value: subcategoryList,
        inline: false
      });
    }

    await message.reply({
      embeds: [embed]
    });
  } catch (error) {
    logger.error('Shop categories error', error, {
      module: 'ShopCommand',
      function: 'showShopCategories',
      user: message.author?.id
    });

    const embed = new EmbedBuilder()
      .setColor('#FF0000')
      .setDescription('❌ Có lỗi xảy ra khi tải cửa hàng!');
    await message.reply({ embeds: [embed] });
  }
}

/**
 * Show shop by category name
 */
async function showShopByCategoryName(message, categoryName) {
  try {
    const categories = await getCategories();

    // Find category by name (case insensitive)
    const category = categories.find(cat => cat.name.toLowerCase() === categoryName.toLowerCase());

    if (!category) {
      const embed = new EmbedBuilder()
        .setColor('#FF0000')
        .setDescription(
          `❌ Không tìm thấy danh mục "${categoryName}"!\n\n**Danh mục có sẵn:**\n${categories.map(cat => `- ${cat.name}`).join('\n')}`
        );
      return message.reply({ embeds: [embed] });
    }

    const subcategories = await getSubcategories(category._id);

    if (subcategories.length === 0) {
      const embed = new EmbedBuilder()
        .setColor('#FF0000')
        .setDescription('❌ Không có danh mục con nào trong danh mục này!');
      return message.reply({ embeds: [embed] });
    }

    const defaultSubcategory = subcategories[0];
    const { products, totalPages } = await getProducts(
      defaultSubcategory._id,
      1,
      COIN_CONFIG.SHOP_PRODUCTS_PER_PAGE
    );

    // Create embed and components
    const embed = createShopEmbed(products, category.name, defaultSubcategory.name, 1, totalPages);
    const subcategorySelect = createSubcategorySelect(subcategories, defaultSubcategory._id);

    // Only show navigation buttons if there are more than 5 products (multiple pages)
    const components =
      totalPages > 1
        ? [createNavigationButtons(1, totalPages, defaultSubcategory._id), subcategorySelect]
        : [subcategorySelect];

    await message.reply({
      embeds: [embed],
      components: components
    });

    // Select menu and button interactions will be handled in interactionCreate.js

    console.log('[SHOP DEBUG] Shop command setup completed successfully');
  } catch (error) {
    logger.error('Shop by category name error', error, {
      module: 'ShopCommand',
      function: 'showShopByCategoryName',
      user: message.author?.id
    });

    const embed = new EmbedBuilder()
      .setColor('#FF0000')
      .setDescription('❌ Có lỗi xảy ra khi tải cửa hàng!');
    await message.reply({ embeds: [embed] });
  }
}

/**
 * Main shop command execution
 */
async function executeShop(message, args) {
  const categoryName = args[0]?.toLowerCase();

  if (!categoryName) {
    // Show overview without select menu
    await showShopCategories(message);
  } else {
    // Show specific category by name
    await showShopByCategoryName(message, categoryName);
  }
}

// Cache management functions
export function invalidateShopCache(pattern = 'shop_') {
  shopCache.invalidate(pattern);
  console.log(`[CACHE] Invalidated cache with pattern: ${pattern}`);
}

export function clearShopCache() {
  shopCache.clear();
  console.log('[CACHE] Cleared all shop cache');
}

export function getShopCacheStats() {
  return shopCache.getStats();
}

// Export các hàm cần thiết cho interaction handlers
export {
  getCategories,
  getSubcategories,
  getProducts,
  createShopEmbed,
  createNavigationButtons,
  createSubcategorySelect
};

export default {
  name: 'shop',
  aliases: ['cuahang'],
  description: 'Xem cửa hàng MixxShop với sản phẩm interactive',

  async execute(message, args) {
    await executeShop(message, args);
  }
};
