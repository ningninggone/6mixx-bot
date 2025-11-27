/**
 * Shop Handler
 * Handles UI interactions for shop system
 */

import { ActionRowBuilder, ButtonBuilder, ButtonStyle, StringSelectMenuBuilder, StringSelectMenuOptionBuilder } from 'discord.js';
import { shopService } from './ShopService.js';
import {
  createBuySuccessEmbed,
  createShopEmbed,
  createInventoryCategoriesEmbed,
  createInventorySubcategoryEmbed,
  createInventoryProductEmbed,
  getShopErrorEmbed,
  createProductLoadErrorEmbed,
  createCategoryLoadErrorEmbed,
  createSubcategoryLoadErrorEmbed,
  createCategoryNotFoundErrorEmbed,
  createBuyCancellationEmbed
} from './messages.js';
import { SHOP_CONFIG } from './config.js';
import { logger } from '../../../shared/utils/logger.js';

/**
 * Shop Handler class for UI interactions
 */
class ShopHandler {
  constructor() {
    // Map to store timeout IDs for auto-cancel
    this.shopTimeouts = new Map();
  }

  /**
   * Handle shop-related interactions
   * @param {Interaction} interaction - Discord interaction
   * @returns {Promise<boolean>} - True if handled
   */
  async handleInteraction(interaction) {
    if (!interaction.isButton() && !interaction.isStringSelectMenu()) return false;

    const { customId } = interaction;

    try {
      // Handle shop navigation
      if (customId.startsWith('shop_nav_') || customId.startsWith('shop_first_') || customId.startsWith('shop_prev_') ||
          customId.startsWith('shop_next_') || customId.startsWith('shop_last_')) {
        return await this.handleShopNavigation(interaction, customId);
      }

      // Handle shop selection
      if (customId.startsWith('shop_select_')) {
        return await this.handleShopSelection(interaction, customId);
      }

      // Handle buy confirmation
      if (customId.startsWith('shop_buy_confirm_')) {
        return await this.handleBuyConfirmation(interaction, customId);
      }

      // Handle buy cancellation
      if (customId.startsWith('shop_buy_cancel_')) {
        return await this.handleBuyCancellation(interaction, customId);
      }

      // Handle inventory navigation
      if (customId.startsWith('inv_') && (customId.includes('_first_') || customId.includes('_prev_') || customId.includes('_next_') || customId.includes('_last_'))) {
        return await this.handleShopNavigation(interaction, customId);
      }

      // Handle inventory selection
      if (customId.startsWith('inv_select_')) {
        return await this.handleInventorySelection(interaction, customId);
      }

      return false;
    } catch (error) {
      // Silently ignore interaction errors (expired, already acknowledged, etc.)
      if (error.code === 10062 || error.code === 40060) {
        return false;
      }
      logger.error('Error handling shop interaction', error, {
        customId,
        userId: interaction.user?.id,
        module: 'ShopHandler',
        function: 'handleInteraction'
      });

      // Try to respond with error if possible
      try {
        if (!interaction.replied && !interaction.deferred) {
          await interaction.reply({
            embeds: [getShopErrorEmbed('DATABASE_ERROR')],
            ephemeral: true
          });
        }
      } catch {
        // Silently ignore reply errors (interaction already acknowledged, expired, etc.)
      }

      return true;
    }
  }

  /**
   * Handle shop navigation
   * @param {Interaction} interaction - Button interaction
   * @param {string} customId - Custom ID
   * @returns {Promise<boolean>}
   */
  async handleShopNavigation(interaction, customId) {
    try {
      await interaction.deferUpdate();
    } catch (deferError) {
      logger.warn('Failed to defer update, interaction may be expired', {
        customId,
        userId: interaction.user?.id,
        error: deferError.message
      });
      return true;
    }

    try {
      // Detect context
      const isBaloContext = customId.startsWith('inv_');

      const parts = customId.split('_');
      let action, subcategoryId;

      // Parse different customId formats
      if (customId.startsWith('shop_nav_')) {
        // shop_nav_[action]_[userId] format
        action = parts[2];
        // subcategoryId will be determined from context
      } else {
        // shop_[action]_[subcategoryId] format (old format)
        action = parts[1];
        subcategoryId = parts[2];
      }

      if (!action) {
        logger.warn('Invalid navigation action', { customId });
        return true;
      }

      // Parse current page from embed footer
      const embedFooter = interaction.message.embeds[0]?.footer?.text || '';
      const pageMatch = embedFooter.match(/Trang (\d+)\/(\d+)/);
      if (!pageMatch) {
        logger.warn('Could not parse current page from embed', { embedFooter });
        return true;
      }

      const currentPage = parseInt(pageMatch[1]);
      const totalPages = parseInt(pageMatch[2]);

      // Parse subcategory name from footer if available
      const footerParts = embedFooter.split(' • ');
      let footerSubcategoryName = footerParts.length > 1 ? footerParts[1] : '';

      // Calculate new page
      let newPage = currentPage;
      switch (action) {
        case 'first':
          newPage = 1;
          break;
        case 'prev':
          newPage = Math.max(1, currentPage - 1);
          break;
        case 'next':
          newPage = Math.min(totalPages, currentPage + 1);
          break;
        case 'last':
          newPage = totalPages;
          break;
        default:
          logger.warn('Unknown navigation action', { action });
          return true;
      }

      // If page didn't change, do nothing
      if (newPage === currentPage) {
        return true;
      }

      // Get category info for embed
      const embedTitle = interaction.message.embeds[0]?.title || '';
      let titleMatch = embedTitle.match(/Cửa hàng MixxShop - (.+)/); // Shop title
      if (!titleMatch) {
        titleMatch = embedTitle.match(/Balo của bạn - (.+)/); // Balo title
      }
      if (!titleMatch) {
        logger.warn('Could not parse category from embed title', { embedTitle });
        return true;
      }

      const categoryName = titleMatch[1];

      let products, updatedTotalPages, subcategoryName;

      if (isBaloContext) {
        // Balo context - get products by category name
        const inventoryResult = await shopService.getInventoryCategoriesWithSubcategories(interaction.user.id);
        if (!inventoryResult.success) {
          logger.warn('Could not get inventory categories for navigation');
          return true;
        }

        const inventoryCategory = inventoryResult.categories.find(cat =>
          cat.name.toLowerCase() === categoryName.toLowerCase()
        );

        if (!inventoryCategory) {
          logger.warn('Inventory category not found', { categoryName });
          return true;
        }

        if (!inventoryCategory.subcategories || !Array.isArray(inventoryCategory.subcategories)) {
          logger.warn('Inventory category has no subcategories', { categoryName });
          return true;
        }

        // Set default subcategory
        const subcategoriesWithProducts = inventoryCategory.subcategories.filter(sub => sub.productCount > 0);
        const defaultSubcategory = subcategoriesWithProducts[0] || inventoryCategory.subcategories[0];

        // Get subcategoryId from footer subcategory name
        let subcategoryId = null;
        if (footerSubcategoryName && footerSubcategoryName !== 'Sản phẩm') {
          const subcategory = inventoryCategory.subcategories.find(sub => sub.name === footerSubcategoryName);
          if (subcategory) {
            subcategoryId = subcategory._id.toString();
          }
        }

        // If no subcategoryId found, use default subcategory
        if (!subcategoryId) {
          subcategoryId = defaultSubcategory._id.toString();
          subcategoryName = defaultSubcategory.name;
        } else {
          subcategoryName = footerSubcategoryName;
        }

        // Get products from specific subcategory
        const productsResult = await shopService.getInventoryProducts(interaction.user.id, subcategoryId, newPage);
        if (!productsResult.success) {
          await interaction.editReply({
            embeds: [createProductLoadErrorEmbed()],
            components: []
          });
          return;
        }

        products = productsResult.data.products;
        updatedTotalPages = productsResult.data.totalPages;

      } else {
        // Shop context
        // Get category
        const categoriesResult = await shopService.getCategories();
        if (!categoriesResult.success) {
          logger.warn('Could not get categories for navigation');
          return true;
        }

        const category = categoriesResult.categories.find(cat =>
          cat.name.toLowerCase() === categoryName.toLowerCase()
        );

        if (!category) {
          logger.warn('Category not found', { categoryName });
          return true;
        }

        // Get subcategories
        const subcategoriesResult = await shopService.getSubcategories(category._id);
        if (!subcategoriesResult.success || subcategoriesResult.subcategories.length === 0) {
          logger.warn('Could not get subcategories for navigation');
          return true;
        }

        // Get subcategoryId from embed title if not already parsed
        if (!subcategoryId) {
          // Use first subcategory (this matches the current behavior)
          subcategoryId = subcategoriesResult.subcategories[0]._id.toString();
        }

        // Load products for new page
        const productsResult = await shopService.getProducts(subcategoryId, newPage);
        if (!productsResult.success) {
          await interaction.editReply({
            embeds: [createProductLoadErrorEmbed()],
            components: []
          });
          return;
        }

        const { products: shopProducts, totalPages: shopTotalPages } = productsResult.data;
        products = shopProducts;
        updatedTotalPages = shopTotalPages;

        // Add versions to products
        for (const product of products) {
          if (product.hasVersions) {
            const versionsResult = await shopService.getProductVersions(product._id);
            if (versionsResult.success) {
              product.versions = versionsResult.versions.map(v => v.versionName);
            }
          }
        }

        // Get subcategory name for footer
        const selectedSubcategory = subcategoriesResult.subcategories.find(sub => sub._id.toString() === subcategoryId.toString());
        subcategoryName = footerSubcategoryName || (selectedSubcategory ? selectedSubcategory.name : 'Sản phẩm');
      }

      // Create updated embed - detect context
      let embed;
      if (isBaloContext) {
        const startIndex = (newPage - 1) * SHOP_CONFIG.PRODUCTS_PER_PAGE;
        embed = createInventoryProductEmbed(categoryName, products, newPage, updatedTotalPages, subcategoryName, 0, 0, 0, startIndex);
      } else {
        embed = createShopEmbed(products, categoryName, subcategoryName, newPage, updatedTotalPages);
      }

      // Create navigation components (always show navigation, just disable when needed)
      const navigationButtons = isBaloContext
        ? this.createInventoryNavigationButtons(newPage, updatedTotalPages)
        : this.createShopNavigationButtons(newPage, updatedTotalPages, subcategoryId);

      // Keep subcategory select if it exists in current components
      const currentComponents = interaction.message.components || [];
      const subcategorySelectCustomId = isBaloContext ? 'inv_select_subcategory' : 'shop_subcategory_select';
      const subcategorySelect = currentComponents.find(comp =>
        comp.components?.[0]?.customId === subcategorySelectCustomId
      );

      const components = [];
      components.push(...navigationButtons);
      if (subcategorySelect) {
        components.push(subcategorySelect);
      }

      await interaction.editReply({
        embeds: [embed],
        components: components
      });

      logger.info('Shop navigation handled successfully', {
        userId: interaction.user.id,
        action,
        subcategoryId,
        fromPage: currentPage,
        toPage: newPage,
        totalPages: updatedTotalPages,
        module: 'ShopHandler',
        function: 'handleShopNavigation'
      });

      return true;
    } catch (error) {
      logger.error('Error handling shop navigation', error, {
        customId,
        userId: interaction.user?.id,
        module: 'ShopHandler',
        function: 'handleShopNavigation'
      });

      return true;
    }
  }

  /**
   * Handle shop selection
   * @param {Interaction} interaction - Select menu interaction
   * @param {string} customId - Custom ID
   * @returns {Promise<boolean>}
   */
  async handleShopSelection(interaction, customId) {
    try {
      await interaction.deferUpdate();
    } catch (deferError) {
      logger.warn('Failed to defer update, interaction may be expired', {
        customId,
        userId: interaction.user?.id,
        error: deferError.message
      });
      return true;
    }

    try {
      const selectedValue = interaction.values[0];

      // Handle subcategory selection (value is subcategoryId.toString())
      await this.handleSubcategorySelection(interaction, selectedValue);

      return true;
    } catch (error) {
      logger.error('Error handling shop selection', error, {
        customId,
        userId: interaction.user?.id,
        module: 'ShopHandler',
        function: 'handleShopSelection'
      });

      return true;
    }
  }

  /**
   * Common helper to prepare products with versions for display
   * @param {Array} products - Products array
   * @returns {Promise<Array>} Products with versions populated
   */
  async prepareProductsWithVersions(products) {
    const preparedProducts = [];

    for (const product of products) {
      const preparedProduct = { ...product };

      if (preparedProduct.hasVersions) {
        const versionsResult = await shopService.getProductVersions(preparedProduct._id);
        if (versionsResult.success && versionsResult.versions && Array.isArray(versionsResult.versions)) {
          preparedProduct.versions = versionsResult.versions.map(v => v.versionName);
        } else {
          preparedProduct.versions = [];
        }
      }

      preparedProducts.push(preparedProduct);
    }

    return preparedProducts;
  }

  /**
   * Handle subcategory selection
   * @param {Interaction} interaction - Select menu interaction
   * @param {string} subcategoryId - Selected subcategory ID
   * @returns {Promise<void>}
   */
  async handleSubcategorySelection(interaction, subcategoryId) {
    try {
      // Get products for the selected subcategory
      const productsResult = await shopService.getProducts(subcategoryId, 1);

      if (!productsResult.success) {
        await interaction.editReply({
          embeds: [createProductLoadErrorEmbed()],
          components: []
        });
        return;
      }

      const { products: rawProducts, totalPages } = productsResult.data;
      const products = await this.prepareProductsWithVersions(rawProducts);

      // Parse category from embed title (format: "Cửa hàng MixxShop - [Category]")
      const embedTitle = interaction.message.embeds[0]?.title || '';
      const categoryNameMatch = embedTitle.match(/Cửa hàng MixxShop - (.+)/);
      const categoryName = categoryNameMatch ? categoryNameMatch[1] : 'MixxShop';

      // Get category and subcategories info
      const categoriesResult = await shopService.getCategories();
      if (!categoriesResult.success) {
        await interaction.editReply({
          embeds: [createCategoryLoadErrorEmbed()],
          components: []
        });
        return;
      }

      const category = categoriesResult.categories.find(cat =>
        cat.name.toLowerCase() === categoryName.toLowerCase()
      );

      if (!category) {
        await interaction.editReply({
          embeds: [createCategoryNotFoundErrorEmbed()],
          components: []
        });
        return;
      }

      // Get subcategories for this category
      const subcategoriesResult = await shopService.getSubcategories(category._id);
      if (!subcategoriesResult.success) {
        await interaction.editReply({
          embeds: [createSubcategoryLoadErrorEmbed()],
          components: []
        });
        return;
      }

      const subcategories = subcategoriesResult.subcategories;
      const selectedSubcategory = subcategories.find(sub => sub._id.toString() === subcategoryId.toString());
      const subcategoryName = selectedSubcategory ? selectedSubcategory.name : 'Sản phẩm';

      // Create embed
      const embed = createShopEmbed(products, categoryName, subcategoryName, 1, totalPages);

      // Create components: navigation buttons + subcategory select (navigation on top, select below)
      const subcategorySelect = this.createSubcategorySelect(subcategories, subcategoryId);
      const navigationButtons = this.createShopNavigationButtons(1, totalPages, subcategoryId);

      const components = [...navigationButtons, ...subcategorySelect];

      await interaction.editReply({
        embeds: [embed],
        components: components
      });

      // Subcategory selection handled successfully

    } catch (error) {
      logger.error('Error handling subcategory selection', error, {
        subcategoryId,
        userId: interaction.user?.id,
        module: 'ShopHandler',
        function: 'handleSubcategorySelection'
      });
    }
  }

  /**
   * Handle buy confirmation
   * @param {Interaction} interaction - Button interaction
   * @param {string} customId - Custom ID
   * @returns {Promise<boolean>}
   */
  async handleBuyConfirmation(interaction, customId) {
    try {
      await interaction.deferUpdate();
    } catch (deferError) {
      logger.warn('Failed to defer update, interaction may be expired', {
        customId,
        userId: interaction.user?.id,
        error: deferError.message
      });
      return true;
    }

    try {
      const parts = customId.split('_');
      const userId = parts[3];
      const productCode = parts[4];
      const quantity = parseInt(parts[5]);

      if (interaction.user.id !== userId) {
        return false; // Not the initiator
      }

      // Clear timeout
      const messageId = interaction.message?.id;
      if (messageId && this.shopTimeouts.has(messageId)) {
        clearTimeout(this.shopTimeouts.get(messageId));
        this.shopTimeouts.delete(messageId);
      }

      // Execute purchase
      const purchaseResult = await shopService.executePurchase(userId, productCode, quantity);

      if (purchaseResult.success) {
        const { product, quantity: qty, totalCost, newBalance, orderId, dailyIncomeIncrease, newDailyIncome } = purchaseResult.data;

        // Get the actual purchased versions from ShopOrder
        const { ShopOrder } = await import('../../../database/models/index.js');
        const shopOrder = await ShopOrder.findById(orderId).populate('versions.versionId', 'versionName');
        const purchasedVersions = shopOrder.versions;


        // If product has versions, start with "Đang mở túi mù..." field
        let initialRevealedVersions = [];
        let isInitialRevealing = false;

        if (purchasedVersions && purchasedVersions.length > 0) {
          isInitialRevealing = true;
        }

        // Create initial success embed with versions field if applicable
        const initialSuccessEmbed = createBuySuccessEmbed(product, qty, totalCost, newBalance, null, initialRevealedVersions, isInitialRevealing, dailyIncomeIncrease, newDailyIncome);

        await interaction.editReply({
          embeds: [initialSuccessEmbed],
          components: []
        });

        // If product has versions, reveal them one by one like old buy system
        if (purchasedVersions && purchasedVersions.length > 0) {
          const versionCounts = new Map();

          // Reveal versions from purchased order (each reveal = 1 version)
          for (let i = 0; i < qty; i++) {
            await new Promise(resolve => setTimeout(resolve, SHOP_CONFIG.VERSION_REVEAL_DELAY_MS));

            // Find the version at this index in purchasedVersions
            let versionFound = false;
            for (const purchasedVersion of purchasedVersions) {
              if (purchasedVersion.quantity > 0) {
                const versionName = purchasedVersion.versionId.versionName;

                // Update count for this version
                const currentCount = versionCounts.get(versionName) || 0;
                versionCounts.set(versionName, currentCount + 1);

                // Decrease quantity in purchased version
                purchasedVersion.quantity--;

                versionFound = true;
                break;
              }
            }

            if (!versionFound) break; // No more versions to reveal

            // Build revealed versions display
            const revealedVersions = [];
            for (const [versionName, count] of versionCounts.entries()) {
              revealedVersions.push(`${versionName} (x${count})`);
            }

            // Update embed with revealed versions
            const updatedEmbed = createBuySuccessEmbed(product, qty, totalCost, newBalance, null, revealedVersions, i < qty - 1, dailyIncomeIncrease, newDailyIncome);

            await interaction.editReply({
              embeds: [updatedEmbed],
              components: []
            });
          }
        }
      } else {
        const errorEmbed = getShopErrorEmbed(purchaseResult.error, purchaseResult.data);
        await interaction.editReply({
          embeds: [errorEmbed],
          components: []
        });
      }

      return true;
    } catch (error) {
      logger.error('Error handling buy confirmation', error, {
        customId,
        userId: interaction.user?.id,
        module: 'ShopHandler',
        function: 'handleBuyConfirmation'
      });

      return true;
    }
  }

  /**
   * Handle buy cancellation
   * @param {Interaction} interaction - Button interaction
   * @param {string} customId - Custom ID
   * @returns {Promise<boolean>}
   */
  async handleBuyCancellation(interaction, customId) {
    try {
      await interaction.deferUpdate();
    } catch (deferError) {
      logger.warn('Failed to defer update, interaction may be expired', {
        customId,
        userId: interaction.user?.id,
        error: deferError.message
      });
      return true;
    }

    try {
      const parts = customId.split('_');
      const userId = parts[3];

      if (interaction.user.id !== userId) {
        return false; // Not the initiator
      }

      // Clear timeout
      const messageId = interaction.message?.id;
      if (messageId && this.shopTimeouts.has(messageId)) {
        clearTimeout(this.shopTimeouts.get(messageId));
        this.shopTimeouts.delete(messageId);
      }

      const cancelEmbed = createBuyCancellationEmbed();

      await interaction.editReply({
        embeds: [cancelEmbed],
        components: []
      });

      return true;
    } catch (error) {
      logger.error('Error handling buy cancellation', error, {
        customId,
        userId: interaction.user?.id,
        module: 'ShopHandler',
        function: 'handleBuyCancellation'
      });

      return true;
    }
  }

  /**
   * Handle inventory navigation buttons
   * @param {Interaction} interaction - Discord interaction
   * @param {string} customId - Custom ID of the button
   * @returns {Promise<boolean>} - True if handled
   */
  async handleInventoryNavigation(interaction, customId) {
    try {
      await interaction.deferUpdate();
    } catch (deferError) {
      logger.warn('Failed to defer update, interaction may be expired', {
        customId,
        userId: interaction.user?.id,
        error: deferError.message
      });

      // Try to edit reply with error message instead of just returning
      try {
        await interaction.editReply({
          embeds: [getShopErrorEmbed('UNKNOWN_ERROR')],
          components: []
        });
      } catch (editError) {
        logger.error('Failed to edit reply after defer failed', {
          customId,
          userId: interaction.user?.id,
          deferError: deferError.message,
          editError: editError.message
        });
      }

      return true;
    }

    try {
      const userId = interaction.user.id;
      const parts = customId.split('_');
      const action = parts[1]; // nav, first, prev, next, last

      // Extract context from message embed
      const embed = interaction.message.embeds[0];
      if (!embed) {
        await interaction.editReply({
          embeds: [getShopErrorEmbed('DATABASE_ERROR')],
          components: []
        });
        return true;
      }

      // Parse current page from embed footer or title
      let pageMatch = null;

      // First try footer (for shop and balo: "Trang 1/5")
      const embedFooter = embed.footer?.text || '';
      pageMatch = embedFooter.match(/Trang (\d+)\/(\d+)/);

      // If not found in footer, try title (fallback)
      if (!pageMatch) {
        const embedTitle = embed.title || '';
        pageMatch = embedTitle.match(/(\d+)\/(\d+)$/);
      }

      if (!pageMatch) {
        logger.warn('Could not parse current page from embed footer or title', {
          embedFooter: embed.footer?.text,
          embedTitle: embed.title
        });
        await interaction.editReply({
          embeds: [getShopErrorEmbed('DATABASE_ERROR')],
          components: []
        });
        return true;
      }

      const currentPage = parseInt(pageMatch[1]);
      const totalPages = parseInt(pageMatch[2]);

      // Calculate new page
      let newPage;
      switch (action) {
        case 'first':
          newPage = 1;
          break;
        case 'prev':
          newPage = Math.max(1, currentPage - 1);
          break;
        case 'next':
          newPage = Math.min(totalPages, currentPage + 1);
          break;
        case 'last':
          newPage = totalPages;
          break;
        default:
          newPage = currentPage;
      }


      if (newPage === currentPage) {
        // No change needed, just update button states
        const navigationButtons = this.createInventoryNavigationButtons(currentPage, totalPages);
        await interaction.editReply({ components: navigationButtons });
        return true;
      }

      // Determine context type from embed description or fields
      const description = embed.description || '';
      const fields = embed.fields || [];

      // Check if this is categories view
      if (description.includes('danh mục') && fields.some(field => field.value.includes('sản phẩm'))) {
        // Categories view
        const categoriesResult = await shopService.getInventoryCategories(userId);
        if (!categoriesResult.success) {
          await interaction.editReply({
            embeds: [getShopErrorEmbed('DATABASE_ERROR')],
            components: []
          });
          return true;
        }

        const embedData = createInventoryCategoriesEmbed(categoriesResult.categories, newPage, 1);
        const navigationButtons = this.createInventoryNavigationButtons(newPage, 1);
        const components = [...navigationButtons];

        await interaction.editReply({
          embeds: [embedData],
          components
        });

      } else if (description.includes('tiểu mục')) {
        // Subcategories view - need to extract category from title or context
        const categoryName = embed.title.split(' ')[0]; // Assume first word is category name

        // For now, we need to get category ID from category name
        // This is a limitation - we might need to store categoryId in customId or embed footer
        const categoriesResult = await shopService.getCategories();
        if (!categoriesResult.success) {
          await interaction.editReply({
            embeds: [getShopErrorEmbed('DATABASE_ERROR')],
            components: []
          });
          return true;
        }

        const category = categoriesResult.categories.find(cat => cat.name === categoryName);
        if (!category) {
          await interaction.editReply({
            embeds: [getShopErrorEmbed('DATABASE_ERROR')],
            components: []
          });
          return true;
        }

        const subcategoriesResult = await shopService.getInventorySubcategories(userId, category._id);
        if (!subcategoriesResult.success) {
          await interaction.editReply({
            embeds: [getShopErrorEmbed('DATABASE_ERROR')],
            components: []
          });
          return true;
        }

        const embedData = createInventorySubcategoryEmbed(categoryName, subcategoriesResult.subcategories, newPage, 1);
        const navigationButtons = this.createInventoryNavigationButtons(newPage, 1);
        const subcategorySelect = this.createInventorySubcategorySelect(subcategoriesResult.subcategories);

        await interaction.editReply({
          embeds: [embedData],
          components: [...navigationButtons, ...subcategorySelect]
        });

      } else {
        // Products view - extract category from title
        const title = embed.title;
        let categoryName = '';

        // Extract category name from title like "Balo của bạn - Merch"
        if (title.includes('Balo của bạn - ')) {
          categoryName = title.replace('Balo của bạn - ', '').trim();
        } else if (title.startsWith('Cửa hàng MixxShop - ')) {
          categoryName = title.replace('Cửa hàng MixxShop - ', '').trim();
        }

        if (!categoryName) {
          await interaction.editReply({
            embeds: [getShopErrorEmbed('DATABASE_ERROR')],
            components: []
          });
          return true;
        }

        // Get category ID from category name
        const categoriesResult = await shopService.getCategories();
        if (!categoriesResult.success) {
          await interaction.editReply({
            embeds: [getShopErrorEmbed('DATABASE_ERROR')],
            components: []
          });
          return true;
        }

        const category = categoriesResult.categories.find(cat => cat.name === categoryName);
        if (!category) {
          await interaction.editReply({
            embeds: [getShopErrorEmbed('DATABASE_ERROR')],
            components: []
          });
          return true;
        }

        // Get products for this category with new page
        const productsResult = await shopService.getInventoryProductsByCategory(userId, category._id, newPage, SHOP_CONFIG.PRODUCTS_PER_PAGE);
        if (!productsResult.success) {
          await interaction.editReply({
            embeds: [getShopErrorEmbed('DATABASE_ERROR')],
            components: []
          });
          return true;
        }

        const { products, totalPages: newTotalPages } = productsResult.data;

        // Create embed and components
        const startIndex = (newPage - 1) * SHOP_CONFIG.PRODUCTS_PER_PAGE;
        const embedData = createInventoryProductEmbed(categoryName, products, newPage, newTotalPages, '', 0, 0, 0, startIndex);
        const navigationButtons = this.createInventoryNavigationButtons(newPage, newTotalPages);

        // Get subcategories for select menu
        const inventoryResult = await shopService.getInventoryCategoriesWithSubcategories(userId);
        if (!inventoryResult.success) {
          await interaction.editReply({
            embeds: [getShopErrorEmbed('DATABASE_ERROR')],
            components: []
          });
          return true;
        }

        const inventoryCategory = inventoryResult.categories.find(cat => cat.name === categoryName);
        const subcategorySelect = inventoryCategory && inventoryCategory.subcategories.length > 0
          ? this.createInventorySubcategorySelect(inventoryCategory.subcategories, inventoryCategory.subcategories[0]?._id?.toString())
          : [];

        await interaction.editReply({
          embeds: [embedData],
          components: [...navigationButtons, ...subcategorySelect]
        });
      }

      return true;
    } catch (error) {
      logger.error('Error in handleInventoryNavigation', error, {
        customId,
        userId: interaction.user?.id,
        module: 'ShopHandler',
        function: 'handleInventoryNavigation'
      });

      try {
        await interaction.editReply({
          embeds: [getShopErrorEmbed('DATABASE_ERROR')],
          components: []
        });
      } catch (editError) {
        logger.error('Failed to edit reply in handleInventoryNavigation', editError);
      }

      return true;
    }
  }

  /**
   * Handle inventory selection from dropdowns
   * @param {Interaction} interaction - Discord interaction
   * @param {string} customId - Custom ID of the select menu
   * @returns {Promise<boolean>} - True if handled
   */
  async handleInventorySelection(interaction, customId) {
    try {
      await interaction.deferUpdate();
    } catch (deferError) {
      logger.warn('Failed to defer update, interaction may be expired', {
        customId,
        userId: interaction.user?.id,
        error: deferError.message
      });
      return true;
    }

    try {

      const userId = interaction.user.id;
      const selectedValue = interaction.values[0];

      if (customId === 'inv_category_select') {
        // Category selected - show subcategories
        const validationResult = await shopService.getInventorySubcategories(userId, selectedValue);
        if (!validationResult.success) {
          await interaction.editReply({
            embeds: [getShopErrorEmbed('DATABASE_ERROR')],
            components: []
          });
          return true;
        }

        // Get category name
        const categoriesResult = await shopService.getCategories();
        const category = categoriesResult.success ?
          categoriesResult.categories.find(cat => cat._id.toString() === selectedValue) : null;
        const categoryName = category ? category.name : 'Danh mục';

        const embedData = createInventorySubcategoryEmbed(categoryName, validationResult.subcategories, 1, 1);
        const navigationButtons = this.createInventoryNavigationButtons(1, 1);
        const subcategorySelect = this.createInventorySubcategorySelect(validationResult.subcategories);

        await interaction.editReply({
          embeds: [embedData],
          components: [...navigationButtons, ...subcategorySelect]
        });
        return true;
      }

      if (customId === 'inv_select_subcategory') {
        // Subcategory selected in balo - show products of selected subcategory
        const productsResult = await shopService.getInventoryProducts(userId, selectedValue, 1);

        if (!productsResult.success || productsResult.data.products.length === 0) {
          await interaction.editReply({
            embeds: [getShopErrorEmbed('Không có sản phẩm nào trong tiểu mục này.')],
            components: []
          });
          return true;
        }

        const { products, totalPages } = productsResult.data;

        // Get subcategory and category info for embed
        const categoriesResult = await shopService.getInventoryCategoriesWithSubcategories(userId);
        let categoryName = 'Balo của bạn';
        let subcategoryName = '';

        if (categoriesResult.success) {
          const category = categoriesResult.categories.find(cat =>
            cat.subcategories.some(sub => sub._id.toString() === selectedValue)
          );
          if (category) {
            categoryName = category.name;
            const subcategory = category.subcategories.find(sub => sub._id.toString() === selectedValue);
            if (subcategory) {
              subcategoryName = subcategory.name;
            }
          }
        }

        const embedData = createInventoryProductEmbed(categoryName, products, 1, totalPages, subcategoryName, 0, 0, 0, 0);
        const navigationButtons = this.createInventoryNavigationButtons(1, totalPages);

        // Create subcategory select menu (only if there are multiple subcategories)
        let subcategorySelect = [];
        if (categoriesResult.success) {
          const category = categoriesResult.categories.find(cat =>
            cat.subcategories.some(sub => sub._id.toString() === selectedValue)
          );
          if (category && category.subcategories.length > 1) {
            subcategorySelect = this.createInventorySubcategorySelect(category.subcategories, selectedValue);
          }
        }

        await interaction.editReply({
          embeds: [embedData],
          components: [...navigationButtons, ...subcategorySelect]
        });

      } else if (customId === 'inv_subcategory_select') {
        // Subcategory selected - show products
        const productsResult = await shopService.getInventoryProducts(userId, selectedValue, 1);
        if (!productsResult.success) {
          await interaction.editReply({
            embeds: [getShopErrorEmbed('DATABASE_ERROR')],
            components: []
          });
          return true;
        }

        // Get subcategory name - extract category name from embed title
        // Format: "Balo của bạn - [Category Name]"
        const embedTitle = interaction.message.embeds[0]?.title || '';
        const categoryNameMatch = embedTitle.match(/Balo của bạn - (.+)/);
        const categoryName = categoryNameMatch ? categoryNameMatch[1] : '';

        const subcategoriesResult = await shopService.getSubcategories(categoryName);
        const subcategory = subcategoriesResult.success ?
          subcategoriesResult.subcategories.find(sub => sub._id.toString() === selectedValue) : null;
        const subcategoryName = subcategory ? subcategory.name : 'Tiểu mục';

        const embedData = createInventoryProductEmbed(categoryName, productsResult.data.products, 1, 1, subcategoryName, 0, 0, 0, 0);
        const navigationButtons = this.createInventoryNavigationButtons(1, 1);
        const components = [...navigationButtons];

        await interaction.editReply({
          embeds: [embedData],
          components
        });
      }

      return true;
    } catch (error) {
      logger.error('Error in handleInventorySelection', error, {
        customId,
        selectedValue: interaction.values?.[0],
        userId: interaction.user?.id,
        module: 'ShopHandler',
        function: 'handleInventorySelection'
      });

      try {
        await interaction.editReply({
          embeds: [getShopErrorEmbed('DATABASE_ERROR')],
          components: []
        });
      } catch (editError) {
        logger.error('Failed to edit reply in handleInventorySelection', editError);
      }

      return true;
    }
  }

  /**
   * Create shop navigation buttons
   * @param {number} currentPage - Current page
   * @param {number} totalPages - Total pages
   * @returns {Array} Action rows
   */
  createShopNavigationButtons(currentPage, totalPages, subcategoryId = null) {
    const components = [];
    const navButtons = [];

    // Use old format with subcategoryId for compatibility
    const prefix = subcategoryId ? `shop_` : 'shop_nav_';
    const suffix = subcategoryId ? `_${subcategoryId}` : '';

    // First page button
    navButtons.push(
      new ButtonBuilder()
        .setCustomId(`${prefix}first${suffix}`)
        .setLabel('⏪ Đầu')
        .setStyle(ButtonStyle.Secondary)
        .setDisabled(currentPage === 1)
    );

    // Previous page button
    navButtons.push(
      new ButtonBuilder()
        .setCustomId(`${prefix}prev${suffix}`)
        .setLabel('⬅️ Trước')
        .setStyle(ButtonStyle.Secondary)
        .setDisabled(currentPage === 1)
    );

    // Next page button
    navButtons.push(
      new ButtonBuilder()
        .setCustomId(`${prefix}next${suffix}`)
        .setLabel('Tiếp ➡️')
        .setStyle(ButtonStyle.Secondary)
        .setDisabled(currentPage === totalPages)
    );

    // Last page button
    navButtons.push(
      new ButtonBuilder()
        .setCustomId(`${prefix}last${suffix}`)
        .setLabel('Cuối ⏩')
        .setStyle(ButtonStyle.Secondary)
        .setDisabled(currentPage === totalPages)
    );

    components.push(new ActionRowBuilder().addComponents(navButtons));
    return components;
  }

  /**
   * Create buy confirmation buttons (matching old format)
   * @param {string} userId - User ID
   * @param {string} productCode - Product code
   * @param {number} quantity - Purchase quantity
   * @returns {Array} Action rows
   */
  createBuyConfirmationButtons(userId, productCode, quantity) {
    const confirmButton = new ButtonBuilder()
      .setCustomId(`shop_buy_confirm_${userId}_${productCode}_${quantity}`)
      .setLabel('Thanh toán')
      .setStyle(ButtonStyle.Success);

    const cancelButton = new ButtonBuilder()
      .setCustomId(`shop_buy_cancel_${userId}`)
      .setLabel('Hủy')
      .setStyle(ButtonStyle.Danger);

    return [new ActionRowBuilder().addComponents(confirmButton, cancelButton)];
  }

  /**
   * Create subcategory select menu
   * @param {Array} subcategories - Subcategory list
   * @param {string} defaultSubcategoryId - Default selected subcategory ID
   * @returns {Array} Action rows
   */
  createSubcategorySelect(subcategories, defaultSubcategoryId = null) {
    if (subcategories.length <= 1) return [];

    const options = subcategories.map(subcategory => {
      // Truncate name if too long for select option
      const label = subcategory.name.length > SHOP_CONFIG.MAX_SELECT_LABEL_LENGTH
        ? subcategory.name.substring(0, SHOP_CONFIG.SELECT_LABEL_TRUNCATE_LENGTH) + '...'
        : subcategory.name;
      const value = subcategory._id.toString();
      const isSelected = defaultSubcategoryId && value === defaultSubcategoryId.toString();

      const option = new StringSelectMenuOptionBuilder()
        .setLabel(label)
        .setValue(value);

      if (isSelected) {
        option.setDefault(true);
      }

      return option;
    });

    const selectMenu = new StringSelectMenuBuilder()
      .setCustomId('shop_subcategory_select')
      .setPlaceholder('Chọn danh mục con')
      .addOptions(options);

    return [new ActionRowBuilder().addComponents(selectMenu)];
  }


  /**
   * Create inventory navigation buttons
   * @param {number} currentPage - Current page
   * @param {number} totalPages - Total pages
   * @returns {Array} Action rows with navigation buttons
   */
  createInventoryNavigationButtons(currentPage, totalPages) {
    const buttons = [];

    // Always create all 4 navigation buttons
    buttons.push(
      new ButtonBuilder()
        .setCustomId('inv_first_1')
        .setLabel('⏪ Đầu')
        .setStyle(ButtonStyle.Secondary)
        .setDisabled(currentPage === 1),

      new ButtonBuilder()
        .setCustomId('inv_prev_1')
        .setLabel('⬅️ Trước')
        .setStyle(ButtonStyle.Secondary)
        .setDisabled(currentPage === 1),

      new ButtonBuilder()
        .setCustomId('inv_next_1')
        .setLabel('Tiếp ➡️')
        .setStyle(ButtonStyle.Secondary)
        .setDisabled(currentPage === totalPages),

      new ButtonBuilder()
        .setCustomId('inv_last_1')
        .setLabel('Cuối ⏩')
        .setStyle(ButtonStyle.Secondary)
        .setDisabled(currentPage === totalPages)
    );

    return [new ActionRowBuilder().addComponents(buttons)];
  }

  /**
   * Create inventory category select dropdown
   * @param {Array} categories - Category list
   * @param {string} defaultCategoryId - Default selected category ID
   * @returns {Array} Action rows
   */
  createInventoryCategorySelect(categories, defaultCategoryId = null) {
    if (categories.length <= 1) return [];

    const options = categories.map(category => {
      const label = category.name.length > SHOP_CONFIG.MAX_SELECT_LABEL_LENGTH
        ? category.name.substring(0, SHOP_CONFIG.SELECT_LABEL_TRUNCATE_LENGTH) + '...'
        : category.name;
      const value = category._id.toString();
      const isSelected = defaultCategoryId && value === defaultCategoryId.toString();

      const option = new StringSelectMenuOptionBuilder()
        .setLabel(label)
        .setValue(value)
        .setDescription(`${category.productCount} sản phẩm`);

      if (isSelected) {
        option.setDefault(true);
      }

      return option;
    });

    const selectMenu = new StringSelectMenuBuilder()
      .setCustomId('inv_category_select')
      .setPlaceholder('Chọn danh mục')
      .addOptions(options);

    return [new ActionRowBuilder().addComponents(selectMenu)];
  }

  /**
   * Create inventory subcategory select dropdown
   * @param {Array} subcategories - Subcategory list
   * @param {string} defaultSubcategoryId - Default selected subcategory ID
   * @returns {Array} Action rows
   */
  createInventorySubcategorySelect(subcategories, defaultSubcategoryId = null) {
    if (subcategories.length <= 1) return [];

    const options = subcategories.map(subcategory => {
      const label = subcategory.name.length > SHOP_CONFIG.MAX_SELECT_LABEL_LENGTH
        ? subcategory.name.substring(0, SHOP_CONFIG.SELECT_LABEL_TRUNCATE_LENGTH) + '...'
        : subcategory.name;
      const value = subcategory._id.toString();
      const isSelected = defaultSubcategoryId && value === defaultSubcategoryId.toString();

      const option = new StringSelectMenuOptionBuilder()
        .setLabel(label)
        .setValue(value)
        .setDescription(`${subcategory.productCount} sản phẩm`);

      if (isSelected) {
        option.setDefault(true);
      }

      return option;
    });

    const selectMenu = new StringSelectMenuBuilder()
      .setCustomId('inv_select_subcategory')
      .setPlaceholder('Chọn tiểu mục')
      .addOptions(options);

    return [new ActionRowBuilder().addComponents(selectMenu)];
  }
}

export const shopHandler = new ShopHandler();
