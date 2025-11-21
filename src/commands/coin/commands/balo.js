import { createInfoEmbed, createErrorEmbed } from '../../../utils/createEmbed.js';
import { shopService, coinService } from '../services/index.js';
import { COIN_CONFIG } from '../utils/config.js';
import { COIN_MESSAGES } from '../utils/messages.js';
import { logger } from '../../../utils/logger.js';
import {
  ActionRowBuilder,
  StringSelectMenuBuilder,
  StringSelectMenuOptionBuilder,
  ButtonBuilder,
  ButtonStyle
} from 'discord.js';
import { shopCache } from '../../../utils/shopCache.js';

// Inventory cache key
const INVENTORY_CACHE_KEY = userId => `inventory_${userId}`;

// Get user's inventory categories
async function getInventoryCategories(userId) {
  try {
    const cacheKey = INVENTORY_CACHE_KEY(userId);
    let categories = shopCache.get(cacheKey);

    if (!categories) {
      logger.info('Getting inventory categories from service', { userId });
      const result = await shopService.getUserPurchases(userId);
      if (!result.success) {
        logger.error('Failed to get user purchases', { userId, error: result.error });
        return [];
      }

      logger.info(`Processing ${result.purchases.length} purchases for categories`, { userId });

      // Group purchases by category
      const categoryMap = new Map();

      result.purchases.forEach(purchase => {
        if (!categoryMap.has(purchase.category)) {
          categoryMap.set(purchase.category, {
            name: purchase.category,
            position: purchase.categoryPosition,
            subcategories: new Map()
          });
        }

        const category = categoryMap.get(purchase.category);
        if (!category.subcategories.has(purchase.subcategory)) {
          category.subcategories.set(purchase.subcategory, {
            name: purchase.subcategory,
            position: purchase.subcategoryPosition,
            products: []
          });
        }

        category.subcategories.get(purchase.subcategory).products.push(purchase);
      });

      // Group products by productId and version within each subcategory
      categories = Array.from(categoryMap.values())
        .sort((a, b) => a.position - b.position)
        .map(category => ({
          ...category,
          subcategories: Array.from(category.subcategories.values())
            .sort((a, b) => a.position - b.position)
            .map(subcategory => ({
              ...subcategory,
              products: groupProductsByType(subcategory.products)
            }))
        }));

      logger.info(`Created ${categories.length} categories`, { userId });

      shopCache.set(cacheKey, categories);
    } else {
      logger.info('Using cached inventory categories', { userId });
    }

    return categories;
  } catch (error) {
    logger.error('Error getting inventory categories', error, {
      module: 'BaloCommand',
      function: 'getInventoryCategories',
      userId
    });
    return [];
  }
}

// Group products by productId and version
function groupProductsByType(products) {
  // Use reduce for better performance and less memory allocation
  const productGroups = products.reduce((groups, product) => {
    // Group by productId only - combine all versions of the same product
    const key = product.productId;

    if (!groups.has(key)) {
      groups.set(key, {
        productId: product.productId,
        productCode: product.productCode || 'N/A',
        productName: product.productName || 'Unknown Product',
        category: product.category,
        subcategory: product.subcategory,
        price: product.price || 0,
        dailyIncome: product.dailyIncome || 0,
        totalQuantity: 0,
        totalPrice: 0,
        totalDailyIncome: 0,
        versions: new Map(), // Track quantity per version
        purchasedAt: product.purchasedAt // Keep the latest purchase date
      });
    }

    const group = groups.get(key);
    group.totalQuantity += product.quantity;
    group.totalPrice += (product.price || 0) * product.quantity;
    group.totalDailyIncome += (product.dailyIncome || 0) * product.quantity;

    // Track versions - only if versionName exists
    if (product.versionName) {
      group.versions.set(
        product.versionName,
        (group.versions.get(product.versionName) || 0) + product.quantity
      );
    }

    // Keep the latest purchase date
    if (new Date(product.purchasedAt) > new Date(group.purchasedAt)) {
      group.purchasedAt = product.purchasedAt;
    }

    return groups;
  }, new Map());

  // Convert to array and sort by product name
  return Array.from(productGroups.values())
    .sort((a, b) => a.productName.localeCompare(b.productName))
    .map(group => ({
      ...group,
      versions: Array.from(group.versions.entries()).sort(([a], [b]) => a.localeCompare(b))
    }));
}

// Show balo categories overview
async function showBaloCategories(message) {
  try {
    const userId = message.author.id;
    const categories = await getInventoryCategories(userId);

    if (categories.length === 0) {
      const balance = await coinService.getUserBalance(userId);
      const embed = createInfoEmbed({
        title: '🎒 Balo trống',
        description: `Bạn chưa sở hữu sản phẩm nào trong cửa hàng!\n\nSố dư hiện tại: **${balance.toLocaleString()}** ${COIN_CONFIG.EMOJI_MIXX_COIN}`,
        fields: [
          {
            name: '💡 Mẹo',
            value: 'Sử dụng lệnh `.shop` để xem và mua sản phẩm!',
            inline: false
          }
        ]
      });
      return message.reply({ embeds: [embed] });
    }

    // Create fields for each category with their subcategories
    const fields = [];
    for (const category of categories) {
      const subcategories = Array.from(category.subcategories.values());
      let subcategoryList = '';

      if (subcategories.length === 0) {
        subcategoryList = 'Không có danh mục con';
      } else {
        subcategories.forEach((sub, index) => {
          subcategoryList += `${index + 1}. ${sub.name}\n`;
        });
      }

      fields.push({
        name: category.name,
        value: subcategoryList,
        inline: false
      });
    }

    const embed = createInfoEmbed({
      title: '🎒 Balo của bạn',
      description:
        'Vui lòng lựa chọn danh mục để xem các sản phẩm hiện có\n\n**Cách sử dụng:**\n`.balo <tên danh mục>`\n\n**Ví dụ:**\n`.balo album`\n`.balo merch`\n`.balo fanlight`',
      fields: fields,
      hasTimestamp: true,
      color: '#FF6B9D' // Custom color for balo
    });

    await message.reply({
      embeds: [embed]
    });
  } catch (error) {
    logger.error('Balo categories error', error, {
      module: 'BaloCommand',
      function: 'showBaloCategories',
      user: message.author?.id
    });

    const embed = createErrorEmbed({
      title: 'Lỗi tải balo',
      description: '❌ Có lỗi xảy ra khi tải balo!'
    });
    await message.reply({ embeds: [embed] });
  }
}

// Get inventory products by subcategory name with pagination
async function getInventoryProducts(
  userId,
  subcategoryName,
  page = 1,
  limit = COIN_CONFIG.SHOP_PRODUCTS_PER_PAGE
) {
  const cacheKey = `inventory_products_${userId}_${subcategoryName}_${page}_${limit}`;
  let result = shopCache.get(cacheKey);

  if (!result) {
    // Get user's grouped inventory and find the subcategory
    const categories = await getInventoryCategories(userId);

    let targetSubcategory = null;
    for (const category of categories) {
      for (const subcategory of category.subcategories) {
        if (subcategory.name.toLowerCase() === subcategoryName.toLowerCase()) {
          targetSubcategory = subcategory;
          break;
        }
      }
      if (targetSubcategory) break;
    }

    if (!targetSubcategory) {
      return { products: [], totalPages: 0, total: 0 };
    }

    const products = targetSubcategory.products || [];
    const skip = (page - 1) * limit;
    const paginatedProducts = products.slice(skip, skip + limit);

    const total = products.length;
    const totalPages = Math.ceil(total / limit);

    result = { products: paginatedProducts, totalPages, total };
    shopCache.set(cacheKey, result);
  }

  return result;
}

// Show balo by category name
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
      const { ShopCategory } = await import('../../../database/models/index.js');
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

      const embed = createErrorEmbed({
        title: title,
        description: description
      });
      return message.reply({ embeds: [embed] });
    }

    const subcategories = Array.from(category.subcategories.values());

    if (subcategories.length === 0) {
      const embed = createErrorEmbed({
        title: 'Danh mục trống',
        description: '❌ Không có danh mục con nào trong danh mục này!'
      });
      return message.reply({ embeds: [embed] });
    }

    const defaultSubcategory = subcategories[0];
    const { products, totalPages } = await getInventoryProducts(
      userId,
      defaultSubcategory.name,
      1,
      COIN_CONFIG.SHOP_PRODUCTS_PER_PAGE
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
        ? [createNavigationButtons(1, totalPages, defaultSubcategory._id), subcategorySelect]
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

    const embed = createErrorEmbed({
      title: 'Lỗi tải balo',
      description: '❌ Có lỗi xảy ra khi tải balo!'
    });
    await message.reply({ embeds: [embed] });
  }
}

// Create inventory embed
function createInventoryEmbed(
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

// Create navigation buttons
function createNavigationButtons(currentPage, totalPages, subcategoryId) {
  return new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId(`balo_first_${subcategoryId}`)
      .setLabel(COIN_MESSAGES.BUTTON_LABELS.FIRST)
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(currentPage === 1),

    new ButtonBuilder()
      .setCustomId(`balo_prev_${subcategoryId}`)
      .setLabel(COIN_MESSAGES.BUTTON_LABELS.PREV)
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(currentPage === 1),

    new ButtonBuilder()
      .setCustomId(`balo_next_${subcategoryId}`)
      .setLabel(COIN_MESSAGES.BUTTON_LABELS.NEXT)
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(currentPage === totalPages),

    new ButtonBuilder()
      .setCustomId(`balo_last_${subcategoryId}`)
      .setLabel(COIN_MESSAGES.BUTTON_LABELS.LAST)
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(currentPage === totalPages)
  );
}

// Create subcategory select menu
function createInventorySubcategorySelect(subcategories, selectedSubcategoryName = null) {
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

// Main balo command execution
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

// Export các hàm cần thiết cho interaction handlers
export {
  getInventoryCategories,
  getInventoryProducts,
  createInventoryEmbed,
  createNavigationButtons,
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

      const embed = createErrorEmbed({
        title: 'Lỗi lệnh balo',
        description: '❌ Có lỗi xảy ra khi thực hiện lệnh balo!'
      });

      await message.reply({ embeds: [embed] });
    }
  }
};
