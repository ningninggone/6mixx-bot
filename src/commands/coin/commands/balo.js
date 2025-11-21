import {
  createInfoEmbed,
  createWarningEmbed,
  createErrorEmbed
} from '../../../utils/createEmbed.js';
import { shopService, coinService } from '../services/index.js';
import { COIN_CONFIG } from '../utils/config.js';
import { COIN_MESSAGES } from '../utils/messages.js';
import { logger } from '../../../utils/logger.js';
import {
  ActionRowBuilder,
  StringSelectMenuBuilder,
  ButtonBuilder,
  ButtonStyle,
  ComponentType,
  MessageFlags
} from 'discord.js';
import { shopCache } from '../../../utils/shopCache.js';

// Inventory cache key
const INVENTORY_CACHE_KEY = userId => `inventory_${userId}`;

// Create category list embed
function createCategoryListEmbed(categories, user) {
  const embed = createInfoEmbed({
    title: `🎒 Balo của ${user.username}`,
    description:
      'Vui lòng lựa chọn danh mục để xem các sản phẩm hiện có\n\n**Cách sử dụng:**\n`.balo <tên danh mục>`',
    fields: categories.map((category, index) => ({
      name: `${index + 1}. ${category.name}`,
      value: `*${Array.from(category.subcategories.values()).length} loại sản phẩm*`,
      inline: true
    }))
  });

  return embed;
}

// Create subcategory list embed for a specific category
function createSubcategoryListEmbed(category, user) {
  const subcategories = Array.from(category.subcategories.values());

  const embed = createInfoEmbed({
    title: `🎒 Balo của ${user.username} - ${category.name}`,
    description: `**Tổng cộng:** ${subcategories.reduce((sum, sub) => sum + sub.products.length, 0)} sản phẩm`,
    fields: subcategories.map((subcategory, index) => {
      const productCount = subcategory.products.length;
      return {
        name: `${index + 1}. ${subcategory.name}`,
        value: `*${productCount} sản phẩm*`,
        inline: false
      };
    })
  });

  return embed;
}

// Get category by name (case insensitive)
function getCategoryByName(categories, categoryName) {
  const normalizedName = categoryName.toLowerCase().trim();
  return categories.find(
    cat =>
      cat.name.toLowerCase().includes(normalizedName) ||
      normalizedName.includes(cat.name.toLowerCase())
  );
}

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

      // Process purchases efficiently using reduce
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
    const key = `${product.productId}-${product.versionId || 'no-version'}`;

    if (!groups.has(key)) {
      groups.set(key, {
        productId: product.productId,
        productCode: product.productCode || 'N/A',
        productName: product.productName || 'Unknown Product',
        category: product.category,
        subcategory: product.subcategory,
        price: product.price || 0,
        dailyIncome: product.dailyIncome || 0,
        versionId: product.versionId,
        versionName: product.versionName,
        totalQuantity: 0,
        totalPrice: 0,
        totalDailyIncome: 0,
        versions: new Map(), // Track quantity per version
        purchasedAt: product.purchasedAt // Keep the latest purchase date
      });
    }

    const group = groups.get(key);
    group.totalQuantity += product.quantity;
    group.totalPrice += product.totalPrice || 0;
    group.totalDailyIncome += (product.dailyIncome || 0) * product.quantity;

    // Track versions
    const versionKey = product.versionName || 'No Version';
    group.versions.set(versionKey, (group.versions.get(versionKey) || 0) + product.quantity);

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

// Create inventory embed
function createInventoryEmbed(products, subcategoryName, currentPage, totalPages, user) {
  const startIndex = (currentPage - 1) * COIN_CONFIG.SHOP_PRODUCTS_PER_PAGE;
  const endIndex = startIndex + COIN_CONFIG.SHOP_PRODUCTS_PER_PAGE;
  const paginatedProducts = products.slice(startIndex, endIndex);

  logger.info(`Creating inventory embed`, {
    subcategoryName,
    currentPage,
    totalPages,
    productsCount: products.length,
    paginatedCount: paginatedProducts.length
  });

  // Calculate total value
  const totalValue = products.reduce((sum, p) => sum + (p.totalPrice || 0), 0);

  const embed = createInfoEmbed({
    title: `🎒 Balo của ${user.username} - ${subcategoryName}`,
    description: `*Tổng cộng: ${products.length} sản phẩm*`,
    fields: paginatedProducts.map((product, index) => {
      const productNumber = startIndex + index + 1;

      let value = `Mã sản phẩm: ${product.productCode || 'N/A'}\n`;
      value += `Giá sản phẩm: ${(product.price || 0).toLocaleString()} ${COIN_CONFIG.EMOJI_MIXX_COIN}\n`;
      value += `Tiền nhận hàng ngày: ${(product.totalDailyIncome || 0).toLocaleString()} ${COIN_CONFIG.EMOJI_MIXX_COIN}\n`;

      if (product.versions && product.versions.length > 0) {
        value += `Các phiên bản${product.versions.length > 1 ? ' (nhận ngẫu nhiên)' : ''}:\n`;
        product.versions.forEach(([versionName, quantity]) => {
          value += `★ ${versionName} (x${quantity})\n`;
        });
      }

      const displayName =
        product.totalQuantity > 1
          ? `${product.productName} (x${product.totalQuantity})`
          : product.productName;

      return {
        name: `${productNumber}. ${displayName}`,
        value: value.trim(),
        inline: false
      };
    }),
    footer: {
      text: `Trang ${currentPage}/${totalPages} • Tổng giá trị: ${totalValue.toLocaleString()} ${COIN_CONFIG.EMOJI_MIXX_COIN}`
    }
  });

  return embed;
}

// Create navigation buttons
function createInventoryNavigationButtons(currentPage, totalPages, subcategoryId) {
  if (totalPages <= 1) return null;

  return new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId(`inventory_first_${subcategoryId}`)
      .setLabel(COIN_MESSAGES.BUTTON_LABELS.FIRST)
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(currentPage === 1),
    new ButtonBuilder()
      .setCustomId(`inventory_prev_${subcategoryId}`)
      .setLabel(COIN_MESSAGES.BUTTON_LABELS.PREV)
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(currentPage === 1),
    new ButtonBuilder()
      .setCustomId(`inventory_page_${currentPage}_${totalPages}_${subcategoryId}`)
      .setLabel(`${currentPage}/${totalPages}`)
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(true),
    new ButtonBuilder()
      .setCustomId(`inventory_next_${subcategoryId}`)
      .setLabel(COIN_MESSAGES.BUTTON_LABELS.NEXT)
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(currentPage === totalPages),
    new ButtonBuilder()
      .setCustomId(`inventory_last_${subcategoryId}`)
      .setLabel(COIN_MESSAGES.BUTTON_LABELS.LAST)
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(currentPage === totalPages)
  );
}

// Create subcategory select menu
function createInventorySubcategorySelect(subcategories, defaultSubcategoryName) {
  return new ActionRowBuilder().addComponents(
    new StringSelectMenuBuilder()
      .setCustomId('inventory_subcategory_select')
      .setPlaceholder('Chọn danh mục con')
      .addOptions(
        subcategories.map(subcategory => ({
          label:
            subcategory.name.length > 25
              ? subcategory.name.substring(0, 22) + '...'
              : subcategory.name,
          value: subcategory.name,
          default: subcategory.name === defaultSubcategoryName
        }))
      )
  );
}

export default {
  name: 'balo',
  aliases: ['tui', 'inventory'],
  description: 'Xem balo và các sản phẩm bạn đã sưu tập',

  async execute(message, args) {
    try {
      const userId = message.author.id;
      const user = message.author;

      logger.info('Starting balo command execution', { userId, username: user.username });

      // Get user's inventory categories
      const categories = await getInventoryCategories(userId);

      logger.info(`Retrieved ${categories.length} categories`, { userId });

      if (categories.length === 0) {
        logger.info('User has no inventory categories', { userId });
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

      // Check if user provided a category argument
      const categoryArg = args[0]?.toLowerCase();

      if (!categoryArg) {
        // No category specified - show category list
        logger.info('No category specified, showing category list', { userId });

        const embed = createCategoryListEmbed(categories, user);

        // Add category selection buttons
        const categoryButtons = categories.slice(0, 5).map(category =>
          new ButtonBuilder()
            .setCustomId(`balo_category_${category.name.toLowerCase().replace(/\s+/g, '_')}`)
            .setLabel(category.name)
            .setStyle(ButtonStyle.Secondary)
        );

        const components = [];
        if (categoryButtons.length > 0) {
          const row = new ActionRowBuilder().addComponents(categoryButtons);
          components.push(row);
        }

        const response = await message.reply({ embeds: [embed], components });

        // Set up collector for category selection
        const collector = response.createMessageComponentCollector({
          componentType: ComponentType.Button,
          time: 300000 // 5 minutes
        });

        collector.on('collect', async interaction => {
          if (interaction.user.id !== message.author.id) {
            await interaction.reply({
              content: '❌ Chỉ người dùng lệnh mới có thể thao tác với balo!',
              flags: MessageFlags.Ephemeral
            });
            return;
          }

          try {
            const customId = interaction.customId;

            if (customId.startsWith('balo_category_')) {
              const categoryName = customId.replace('balo_category_', '').replace(/_/g, ' ');
              const selectedCategory = getCategoryByName(categories, categoryName);

              if (selectedCategory) {
                const subEmbed = createSubcategoryListEmbed(selectedCategory, user);

                // Add subcategory selection buttons
                const subcategories = Array.from(selectedCategory.subcategories.values());
                const subcategoryButtons = subcategories.slice(0, 4).map(subcategory =>
                  new ButtonBuilder()
                    .setCustomId(
                      `balo_subcategory_${selectedCategory.name.toLowerCase().replace(/\s+/g, '_')}_${subcategory.name.toLowerCase().replace(/\s+/g, '_')}`
                    )
                    .setLabel(
                      subcategory.name.length > 20
                        ? subcategory.name.substring(0, 17) + '...'
                        : subcategory.name
                    )
                    .setStyle(ButtonStyle.Primary)
                );

                const subComponents = [];
                if (subcategoryButtons.length > 0) {
                  const row = new ActionRowBuilder().addComponents(subcategoryButtons);
                  subComponents.push(row);
                }

                await interaction.update({ embeds: [subEmbed], components: subComponents });

                // Create collector for subcategory interactions
                const subCollector = interaction.message.createMessageComponentCollector({
                  componentType: ComponentType.Button,
                  time: 300000
                });

                subCollector.on('collect', async subInteraction => {
                  if (subInteraction.user.id !== message.author.id) {
                    await subInteraction.reply({
                      content: '❌ Chỉ người dùng lệnh mới có thể thao tác với balo!',
                      flags: MessageFlags.Ephemeral
                    });
                    return;
                  }

                  try {
                    const subCustomId = subInteraction.customId;

                    if (subCustomId.startsWith('balo_subcategory_')) {
                      const parts = subCustomId.split('_');
                      const subcategoryName = parts.slice(3).join('_').replace(/_/g, ' ');

                      const subcategory = Array.from(selectedCategory.subcategories.values()).find(
                        sub => sub.name.toLowerCase() === subcategoryName.toLowerCase()
                      );

                      if (subcategory) {
                        const products = subcategory.products;
                        const totalPages = Math.ceil(
                          products.length / COIN_CONFIG.SHOP_PRODUCTS_PER_PAGE
                        );

                        const productEmbed = createInventoryEmbed(
                          products,
                          subcategory.name,
                          1,
                          totalPages,
                          user
                        );
                        const subcategorySelect = createInventorySubcategorySelect(
                          selectedCategory.subcategories,
                          subcategory.name
                        );
                        const navigationButtons = createInventoryNavigationButtons(
                          1,
                          totalPages,
                          subcategory.name
                        );

                        const productComponents = navigationButtons
                          ? [subcategorySelect, navigationButtons]
                          : [subcategorySelect];

                        await subInteraction.update({
                          embeds: [productEmbed],
                          components: productComponents
                        });

                        // Create collector for product interactions
                        const productCollector =
                          subInteraction.message.createMessageComponentCollector({
                            time: 300000
                          });

                        productCollector.on('collect', async productInteraction => {
                          if (productInteraction.user.id !== message.author.id) {
                            await productInteraction.reply({
                              content: '❌ Chỉ người dùng lệnh mới có thể thao tác với balo!',
                              flags: MessageFlags.Ephemeral
                            });
                            return;
                          }

                          try {
                            const pCustomId = productInteraction.customId;

                            if (pCustomId === 'inventory_subcategory_select') {
                              // Handle subcategory selection
                              const selectedSubName = productInteraction.values[0];
                              const selectedSub = selectedCategory.subcategories.find(
                                sub => sub.name === selectedSubName
                              );

                              if (selectedSub) {
                                const selectedProducts = selectedSub.products;
                                const selectedTotalPages = Math.ceil(
                                  selectedProducts.length / COIN_CONFIG.SHOP_PRODUCTS_PER_PAGE
                                );

                                const newProductEmbed = createInventoryEmbed(
                                  selectedProducts,
                                  selectedSubName,
                                  1,
                                  selectedTotalPages,
                                  user
                                );
                                const newSubSelect = createInventorySubcategorySelect(
                                  selectedCategory.subcategories,
                                  selectedSubName
                                );
                                const newNavButtons = createInventoryNavigationButtons(
                                  1,
                                  selectedTotalPages,
                                  selectedSubName
                                );

                                const newProductComponents = newNavButtons
                                  ? [newSubSelect, newNavButtons]
                                  : [newSubSelect];

                                await productInteraction.update({
                                  embeds: [newProductEmbed],
                                  components: newProductComponents
                                });
                              }
                            } else if (pCustomId.startsWith('inventory_')) {
                              // Handle navigation buttons
                              const parts = pCustomId.split('_');
                              const action = parts[1];
                              const subName = parts[parts.length - 1];

                              const sub = selectedCategory.subcategories.find(
                                sub => sub.name === subName
                              );
                              if (!sub) return;

                              const prods = sub.products;
                              const totPages = Math.ceil(
                                prods.length / COIN_CONFIG.SHOP_PRODUCTS_PER_PAGE
                              );

                              let newPage = 1;
                              switch (action) {
                                case 'first':
                                  newPage = 1;
                                  break;
                                case 'prev':
                                  newPage = Math.max(1, (parseInt(parts[2]) || 1) - 1);
                                  break;
                                case 'next':
                                  newPage = Math.min(totPages, (parseInt(parts[2]) || 1) + 1);
                                  break;
                                case 'last':
                                  newPage = totPages;
                                  break;
                                default:
                                  newPage = 1;
                              }

                              const newProductEmbed = createInventoryEmbed(
                                prods,
                                subName,
                                newPage,
                                totPages,
                                user
                              );
                              const newSubSelect = createInventorySubcategorySelect(
                                selectedCategory.subcategories,
                                subName
                              );
                              const newNavButtons = createInventoryNavigationButtons(
                                newPage,
                                totPages,
                                subName
                              );

                              const newProductComponents = newNavButtons
                                ? [newSubSelect, newNavButtons]
                                : [newSubSelect];

                              await productInteraction.update({
                                embeds: [newProductEmbed],
                                components: newProductComponents
                              });
                            }
                          } catch (error) {
                            logger.error('Product interaction error', error, {
                              module: 'BaloCommand',
                              function: 'productCollector',
                              user: productInteraction.user.id
                            });

                            const errorEmbed = createWarningEmbed({
                              title: 'Lỗi hệ thống',
                              description: 'Có lỗi xảy ra khi xử lý tương tác!'
                            });

                            if (!productInteraction.replied && !productInteraction.deferred) {
                              await productInteraction.reply({
                                embeds: [errorEmbed],
                                flags: MessageFlags.Ephemeral
                              });
                            }
                          }
                        });

                        productCollector.on('end', () => {
                          const disabledComponents = productComponents.map(row =>
                            ActionRowBuilder.from(row).setComponents(
                              row.components.map(component => {
                                if (component.data.type === ComponentType.Button) {
                                  return ButtonBuilder.from(component).setDisabled(true);
                                } else if (component.data.type === ComponentType.StringSelect) {
                                  return StringSelectMenuBuilder.from(component).setDisabled(true);
                                }
                                return component;
                              })
                            )
                          );

                          subInteraction.message
                            .edit({ components: disabledComponents })
                            .catch(() => {});
                        });
                      }
                    }
                  } catch (error) {
                    logger.error('Subcategory interaction error', error, {
                      module: 'BaloCommand',
                      function: 'subCollector',
                      user: subInteraction.user.id
                    });

                    const errorEmbed = createWarningEmbed({
                      title: 'Lỗi hệ thống',
                      description: 'Có lỗi xảy ra khi xử lý tương tác!'
                    });

                    if (!subInteraction.replied && !subInteraction.deferred) {
                      await subInteraction.reply({
                        embeds: [errorEmbed],
                        flags: MessageFlags.Ephemeral
                      });
                    }
                  }
                });

                subCollector.on('end', () => {
                  const disabledComponents = subComponents.map(row =>
                    ActionRowBuilder.from(row).setComponents(
                      row.components.map(component =>
                        ButtonBuilder.from(component).setDisabled(true)
                      )
                    )
                  );

                  interaction.message.edit({ components: disabledComponents }).catch(() => {});
                });
              }
            }
          } catch (error) {
            logger.error('Category interaction error', error, {
              module: 'BaloCommand',
              function: 'collector',
              user: interaction.user.id
            });

            const errorEmbed = createWarningEmbed({
              title: 'Lỗi hệ thống',
              description: 'Có lỗi xảy ra khi xử lý tương tác!'
            });

            if (!interaction.replied && !interaction.deferred) {
              await interaction.reply({ embeds: [errorEmbed], flags: MessageFlags.Ephemeral });
            }
          }
        });

        collector.on('end', () => {
          const disabledComponents = components.map(row =>
            ActionRowBuilder.from(row).setComponents(
              row.components.map(component => ButtonBuilder.from(component).setDisabled(true))
            )
          );

          response.edit({ components: disabledComponents }).catch(() => {});
        });

        return;
      } else {
        // Category specified - find and show subcategories
        const selectedCategory = getCategoryByName(categories, categoryArg);

        if (!selectedCategory) {
          const embed = createErrorEmbed({
            title: '❌ Danh mục không tìm thấy',
            description: `Không tìm thấy danh mục **"${args[0]}"** trong balo của bạn.\n\n**Các danh mục có sẵn:**\n${categories.map(cat => `• ${cat.name}`).join('\n')}`
          });
          return message.reply({ embeds: [embed] });
        }

        logger.info(`Showing subcategories for category: ${selectedCategory.name}`, { userId });

        const embed = createSubcategoryListEmbed(selectedCategory, user);

        // Add subcategory selection buttons
        const subcategories = Array.from(selectedCategory.subcategories.values());
        const subcategoryButtons = subcategories.slice(0, 4).map(subcategory =>
          new ButtonBuilder()
            .setCustomId(
              `balo_subcategory_${selectedCategory.name.toLowerCase().replace(/\s+/g, '_')}_${subcategory.name.toLowerCase().replace(/\s+/g, '_')}`
            )
            .setLabel(
              subcategory.name.length > 20
                ? subcategory.name.substring(0, 17) + '...'
                : subcategory.name
            )
            .setStyle(ButtonStyle.Primary)
        );

        const components = [];
        if (subcategoryButtons.length > 0) {
          const row = new ActionRowBuilder().addComponents(subcategoryButtons);
          components.push(row);
        }

        const response = await message.reply({ embeds: [embed], components });

        // Set up collector for subcategory interactions
        const collector = response.createMessageComponentCollector({
          componentType: ComponentType.Button,
          time: 300000 // 5 minutes
        });

        collector.on('collect', async interaction => {
          if (interaction.user.id !== message.author.id) {
            await interaction.reply({
              content: '❌ Chỉ người dùng lệnh mới có thể thao tác với balo!',
              flags: MessageFlags.Ephemeral
            });
            return;
          }

          try {
            const customId = interaction.customId;

            if (customId.startsWith('balo_subcategory_')) {
              const parts = customId.split('_');
              const subcategoryName = parts.slice(3).join('_').replace(/_/g, ' ');

              const subcategory = Array.from(selectedCategory.subcategories.values()).find(
                sub => sub.name.toLowerCase() === subcategoryName.toLowerCase()
              );

              if (subcategory) {
                const products = subcategory.products;
                const totalPages = Math.ceil(products.length / COIN_CONFIG.SHOP_PRODUCTS_PER_PAGE);

                const productEmbed = createInventoryEmbed(
                  products,
                  subcategory.name,
                  1,
                  totalPages,
                  user
                );
                const subcategorySelect = createInventorySubcategorySelect(
                  selectedCategory.subcategories,
                  subcategory.name
                );
                const navigationButtons = createInventoryNavigationButtons(
                  1,
                  totalPages,
                  subcategory.name
                );

                const productComponents = navigationButtons
                  ? [subcategorySelect, navigationButtons]
                  : [subcategorySelect];

                await interaction.update({ embeds: [productEmbed], components: productComponents });

                // Create collector for product interactions
                const productCollector = interaction.message.createMessageComponentCollector({
                  time: 300000
                });

                productCollector.on('collect', async productInteraction => {
                  if (productInteraction.user.id !== message.author.id) {
                    await productInteraction.reply({
                      content: '❌ Chỉ người dùng lệnh mới có thể thao tác với balo!',
                      flags: MessageFlags.Ephemeral
                    });
                    return;
                  }

                  try {
                    const pCustomId = productInteraction.customId;

                    if (pCustomId === 'inventory_subcategory_select') {
                      // Handle subcategory selection
                      const selectedSubName = productInteraction.values[0];
                      const selectedSub = selectedCategory.subcategories.find(
                        sub => sub.name === selectedSubName
                      );

                      if (selectedSub) {
                        const selectedProducts = selectedSub.products;
                        const selectedTotalPages = Math.ceil(
                          selectedProducts.length / COIN_CONFIG.SHOP_PRODUCTS_PER_PAGE
                        );

                        const newProductEmbed = createInventoryEmbed(
                          selectedProducts,
                          selectedSubName,
                          1,
                          selectedTotalPages,
                          user
                        );
                        const newSubSelect = createInventorySubcategorySelect(
                          selectedCategory.subcategories,
                          selectedSubName
                        );
                        const newNavButtons = createInventoryNavigationButtons(
                          1,
                          selectedTotalPages,
                          selectedSubName
                        );

                        const newProductComponents = newNavButtons
                          ? [newSubSelect, newNavButtons]
                          : [newSubSelect];

                        await productInteraction.update({
                          embeds: [newProductEmbed],
                          components: newProductComponents
                        });
                      }
                    } else if (pCustomId.startsWith('inventory_')) {
                      // Handle navigation buttons
                      const parts = pCustomId.split('_');
                      const action = parts[1];
                      const subName = parts[parts.length - 1];

                      const sub = selectedCategory.subcategories.find(sub => sub.name === subName);
                      if (!sub) return;

                      const prods = sub.products;
                      const totPages = Math.ceil(prods.length / COIN_CONFIG.SHOP_PRODUCTS_PER_PAGE);

                      let newPage = 1;
                      switch (action) {
                        case 'first':
                          newPage = 1;
                          break;
                        case 'prev':
                          newPage = Math.max(1, (parseInt(parts[2]) || 1) - 1);
                          break;
                        case 'next':
                          newPage = Math.min(totPages, (parseInt(parts[2]) || 1) + 1);
                          break;
                        case 'last':
                          newPage = totPages;
                          break;
                        default:
                          newPage = 1;
                      }

                      const newProductEmbed = createInventoryEmbed(
                        prods,
                        subName,
                        newPage,
                        totPages,
                        user
                      );
                      const newSubSelect = createInventorySubcategorySelect(
                        selectedCategory.subcategories,
                        subName
                      );
                      const newNavButtons = createInventoryNavigationButtons(
                        newPage,
                        totPages,
                        subName
                      );

                      const newProductComponents = newNavButtons
                        ? [newSubSelect, newNavButtons]
                        : [newSubSelect];

                      await productInteraction.update({
                        embeds: [newProductEmbed],
                        components: newProductComponents
                      });
                    }
                  } catch (error) {
                    logger.error('Product interaction error', error, {
                      module: 'BaloCommand',
                      function: 'productCollector',
                      user: productInteraction.user.id
                    });

                    const errorEmbed = createWarningEmbed({
                      title: 'Lỗi hệ thống',
                      description: 'Có lỗi xảy ra khi xử lý tương tác!'
                    });

                    if (!productInteraction.replied && !productInteraction.deferred) {
                      await productInteraction.reply({
                        embeds: [errorEmbed],
                        flags: MessageFlags.Ephemeral
                      });
                    }
                  }
                });

                productCollector.on('end', () => {
                  const disabledComponents = productComponents.map(row =>
                    ActionRowBuilder.from(row).setComponents(
                      row.components.map(component => {
                        if (component.data.type === ComponentType.Button) {
                          return ButtonBuilder.from(component).setDisabled(true);
                        } else if (component.data.type === ComponentType.StringSelect) {
                          return StringSelectMenuBuilder.from(component).setDisabled(true);
                        }
                        return component;
                      })
                    )
                  );

                  interaction.message.edit({ components: disabledComponents }).catch(() => {});
                });
              }
            }
          } catch (error) {
            logger.error('Subcategory interaction error', error, {
              module: 'BaloCommand',
              function: 'collector',
              user: interaction.user.id
            });

            const errorEmbed = createWarningEmbed({
              title: 'Lỗi hệ thống',
              description: 'Có lỗi xảy ra khi xử lý tương tác!'
            });

            if (!interaction.replied && !interaction.deferred) {
              await interaction.reply({ embeds: [errorEmbed], flags: MessageFlags.Ephemeral });
            }
          }
        });

        collector.on('end', () => {
          const disabledComponents = components.map(row =>
            ActionRowBuilder.from(row).setComponents(
              row.components.map(component => ButtonBuilder.from(component).setDisabled(true))
            )
          );

          response.edit({ components: disabledComponents }).catch(() => {});
        });
      }
    } catch (error) {
      logger.error('Lỗi lệnh balo', error, {
        module: 'BaloCommand',
        function: 'execute',
        user: message.author?.id
      });
      const errorEmbed = createWarningEmbed({
        title: COIN_MESSAGES.ERRORS.UNKNOWN_ERROR.title,
        description: COIN_MESSAGES.ERRORS.UNKNOWN_ERROR.description
      });
      await message.reply({ embeds: [errorEmbed] });
    }
  }
};
