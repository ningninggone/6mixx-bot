import {
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  StringSelectMenuBuilder,
  ButtonStyle,
  ComponentType
} from 'discord.js';

import { ShopCategory } from '../../../database/models/ShopCategory.js';
import { ShopSubcategory } from '../../../database/models/ShopSubcategory.js';
import { ShopProduct } from '../../../database/models/ShopProduct.js';
import { ShopProductVersion } from '../../../database/models/ShopProductVersion.js';
import { MESSAGES } from '../../../commands/confession/utils/messages.js';
import { logger } from '../../../utils/logger.js';

/**
 * Get all categories
 */
async function getCategories() {
  return await ShopCategory.find({}).sort({ name: 1 });
}

/**
 * Get subcategories by category ID
 */
async function getSubcategories(categoryId) {
  return await ShopSubcategory.find({ categoryId }).sort({ name: 1 });
}

/**
 * Get products by subcategory ID with pagination
 */
async function getProducts(subcategoryId, page = 1, limit = 5) {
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

  return { products, totalPages, total };
}

/**
 * Create shop embed
 */
function createShopEmbed(products, categoryName, currentPage, totalPages) {
  const embed = new EmbedBuilder()
    .setTitle(`Cửa hàng MixxShop - ${categoryName}`)
    .setColor('#FF6B9D')
    .setFooter({
      text: `Trang ${currentPage}/${totalPages}`,
      iconURL: 'https://i.imgur.com/placeholder.png'
    })
    .setTimestamp();

  // Add product fields
  products.forEach(product => {
    let value = `- Mã sản phẩm: **${product.code || 'N/A'}**\n`;
    value += `- Giá sản phẩm: ${product.price.toLocaleString()} coins\n`;
    value += `- Tiền nhận hàng ngày: ${product.dailyIncome.toLocaleString()} coins`;

    if (product.hasVersions && product.versions && product.versions.length > 0) {
      value += '\n- Các phiên bản (nhận ngẫu nhiên):';
      product.versions.forEach(version => {
        value += `\n★ ${version}`;
      });
    }

    embed.addFields({
      name: product.name,
      value: value,
      inline: false
    });
  });

  return embed;
}

/**
 * Create navigation buttons
 */
function createNavigationButtons(currentPage, totalPages) {
  return new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId('shop_first')
      .setLabel(MESSAGES.BUTTON_LABELS.FIRST)
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(currentPage === 1),

    new ButtonBuilder()
      .setCustomId('shop_prev')
      .setLabel(MESSAGES.BUTTON_LABELS.PREV)
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(currentPage === 1),

    new ButtonBuilder()
      .setCustomId('shop_next')
      .setLabel(MESSAGES.BUTTON_LABELS.NEXT)
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(currentPage === totalPages),

    new ButtonBuilder()
      .setCustomId('shop_last')
      .setLabel(MESSAGES.BUTTON_LABELS.LAST)
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(currentPage === totalPages)
  );
}

/**
 * Create category select menu
 */
function createCategorySelect(categories, selectedCategoryId) {
  const options = categories.map(cat => ({
    label: cat.name,
    value: cat._id.toString(),
    default: cat._id.toString() === selectedCategoryId
  }));

  return new ActionRowBuilder().addComponents(
    new StringSelectMenuBuilder()
      .setCustomId('shop_category_select')
      .setPlaceholder('Chọn danh mục')
      .addOptions(options)
  );
}

/**
 * Create subcategory select menu
 */
function createSubcategorySelect(subcategories, selectedSubcategoryId) {
  const options = subcategories.map(sub => ({
    label: sub.name,
    value: sub._id.toString(),
    default: sub._id.toString() === selectedSubcategoryId
  }));

  return new ActionRowBuilder().addComponents(
    new StringSelectMenuBuilder()
      .setCustomId('shop_subcategory_select')
      .setPlaceholder('Chọn danh mục con')
      .addOptions(options)
  );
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
      .setDescription('Vui lòng lựa chọn danh mục để xem các sản phẩm hiện có')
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

    // Create category select menu
    const categoryOptions = categories.map(cat => ({
      label: cat.name,
      value: cat._id.toString(),
      description: `Xem sản phẩm trong danh mục ${cat.name}`
    }));

    const categorySelect = new ActionRowBuilder().addComponents(
      new StringSelectMenuBuilder()
        .setCustomId('shop_overview_select')
        .setPlaceholder('Chọn danh mục để xem chi tiết')
        .addOptions(categoryOptions)
    );

    const response = await message.reply({
      embeds: [embed],
      components: [categorySelect]
    });

    // Create collector for category selection
    const collector = response.createMessageComponentCollector({
      componentType: ComponentType.StringSelect,
      time: 300000 // 5 minutes
    });

    collector.on('collect', async i => {
      if (i.customId === 'shop_overview_select') {
        await i.deferUpdate();
        const selectedCategoryId = i.values[0];

        // Show detailed view for selected category
        await showShopByCategory(message, selectedCategoryId, response);

        // Stop this collector
        collector.stop();
      }
    });

    collector.on('end', () => {
      // Disable components when collector expires
      message
        .edit({
          embeds: [embed],
          components: [] // Remove all components
        })
        .catch(() => {});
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
 * Show shop by specific category
 */
async function showShopByCategory(message, categoryId, originalResponse) {
  try {
    const categories = await getCategories();
    const selectedCategory = categories.find(c => c._id.toString() === categoryId);

    if (!selectedCategory) {
      const embed = new EmbedBuilder()
        .setColor('#FF0000')
        .setDescription('❌ Danh mục không tồn tại!');
      return message.reply({ embeds: [embed] });
    }

    const subcategories = await getSubcategories(selectedCategory._id);

    if (subcategories.length === 0) {
      const embed = new EmbedBuilder()
        .setColor('#FF0000')
        .setDescription('❌ Không có danh mục con nào trong danh mục này!');
      return message.reply({ embeds: [embed] });
    }

    const defaultSubcategory = subcategories[0];
    const { products, totalPages } = await getProducts(defaultSubcategory._id, 1, 5);

    // Create embed and components
    const embed = createShopEmbed(products, selectedCategory.name, 1, totalPages);
    const navButtons = createNavigationButtons(1, totalPages);
    const categorySelect = createCategorySelect(categories, selectedCategory._id);
    const subcategorySelect = createSubcategorySelect(subcategories, defaultSubcategory._id);

    // Edit the original response or reply with new message
    const response = originalResponse
      ? await originalResponse.edit({
          embeds: [embed],
          components: [navButtons, categorySelect, subcategorySelect]
        })
      : await message.reply({
          embeds: [embed],
          components: [navButtons, categorySelect, subcategorySelect]
        });

    // Create collector for interactions
    const collector = response.createMessageComponentCollector({
      componentType: [ComponentType.Button, ComponentType.StringSelect],
      time: 300000 // 5 minutes
    });

    // State management
    let currentCategoryId = selectedCategory._id;
    let currentSubcategoryId = defaultSubcategory._id;
    let currentPage = 1;

    collector.on('collect', async i => {
      try {
        await i.deferUpdate();

        let updated = false;

        // Handle navigation buttons
        if (i.customId === 'shop_first') {
          currentPage = 1;
          updated = true;
        } else if (i.customId === 'shop_prev' && currentPage > 1) {
          currentPage--;
          updated = true;
        } else if (i.customId === 'shop_next') {
          const { totalPages: newTotalPages } = await getProducts(currentSubcategoryId, 1, 5);
          if (currentPage < newTotalPages) {
            currentPage++;
            updated = true;
          }
        } else if (i.customId === 'shop_last') {
          const { totalPages: newTotalPages } = await getProducts(currentSubcategoryId, 1, 5);
          currentPage = newTotalPages;
          updated = true;
        }

        // Handle category selection
        else if (i.customId === 'shop_category_select') {
          const newCategoryId = i.values[0];
          if (newCategoryId !== currentCategoryId) {
            currentCategoryId = newCategoryId;
            const newSubcategories = await getSubcategories(newCategoryId);

            if (newSubcategories.length > 0) {
              currentSubcategoryId = newSubcategories[0]._id;
              currentPage = 1;
              updated = true;
            }
          }
        }

        // Handle subcategory selection
        else if (i.customId === 'shop_subcategory_select') {
          const newSubcategoryId = i.values[0];
          if (newSubcategoryId !== currentSubcategoryId) {
            currentSubcategoryId = newSubcategoryId;
            currentPage = 1;
            updated = true;
          }
        }

        // Update embed if needed
        if (updated) {
          const currentCategory =
            categories.find(c => c._id.toString() === currentCategoryId) ||
            (await ShopCategory.findById(currentCategoryId));
          const currentSubcategories = await getSubcategories(currentCategoryId);
          const { products, totalPages } = await getProducts(currentSubcategoryId, currentPage, 5);

          const newEmbed = createShopEmbed(products, currentCategory.name, currentPage, totalPages);
          const newNavButtons = createNavigationButtons(currentPage, totalPages);
          const newCategorySelect = createCategorySelect(categories, currentCategoryId);
          const newSubcategorySelect = createSubcategorySelect(
            currentSubcategories,
            currentSubcategoryId
          );

          await i.editReply({
            embeds: [newEmbed],
            components: [newNavButtons, newCategorySelect, newSubcategorySelect]
          });
        }
      } catch (error) {
        console.error('Shop interaction error:', error);
        await i.editReply({
          content: '❌ Có lỗi xảy ra khi xử lý yêu cầu!',
          embeds: [],
          components: []
        });
      }
    });

    collector.on('end', () => {
      // Disable components when collector expires
      if (originalResponse) {
        originalResponse
          .edit({
            embeds: [embed],
            components: [] // Remove all components
          })
          .catch(() => {});
      } else {
        message
          .edit({
            embeds: [embed],
            components: [] // Remove all components
          })
          .catch(() => {});
      }
    });
  } catch (error) {
    logger.error('Shop by category error', error, {
      module: 'ShopCommand',
      function: 'showShopByCategory',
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
async function executeShop(message) {
  await showShopCategories(message);
}

export default {
  name: 'shop',
  aliases: ['cuahang'],
  description: 'Xem cửa hàng MixxShop với sản phẩm interactive',

  async execute(message) {
    await executeShop(message);
  }
};
