/**
 * Shop Handler
 * Handles UI interactions for shop system
 */

import { ActionRowBuilder, ButtonBuilder, ButtonStyle, StringSelectMenuBuilder, StringSelectMenuOptionBuilder } from 'discord.js';
import { shopService } from './ShopService.js';
import {
  createBuySuccessEmbed,
  createShopEmbed,
  getShopErrorEmbed
} from './messages.js';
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
      if (customId.startsWith('shop_nav_')) {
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
      if (customId.startsWith('inv_nav_')) {
        return await this.handleInventoryNavigation(interaction, customId);
      }

      // Handle inventory selection
      if (customId.startsWith('inv_select_')) {
        return await this.handleInventorySelection(interaction, customId);
      }

      return false;
    } catch (error) {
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
      } catch (replyError) {
        logger.error('Failed to send error response', replyError, {
          customId,
          userId: interaction.user?.id
        });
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
      const parts = customId.split('_');
      const action = parts[2]; // nav action (first, prev, next, last)

      // For now, just acknowledge navigation
      // This would be implemented based on current shop state
      logger.info('Shop navigation handled', {
        action,
        userId: interaction.user.id,
        module: 'ShopHandler',
        function: 'handleShopNavigation'
      });

      // Update embed with new page
      await interaction.editReply({
        embeds: [{
          title: '🏪 MixxShop',
          description: 'Navigation feature coming soon!',
          color: 0x00FF00
        }],
        components: []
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

      if (selectedValue.startsWith('shop_select_subcategory_')) {
        // Handle subcategory selection
        const subcategoryId = selectedValue.replace('shop_select_subcategory_', '');
        await this.handleSubcategorySelection(interaction, subcategoryId);
      } else {
        // Handle other selections (placeholder for now)
        logger.info('Shop selection handled', {
          selectedValue,
          userId: interaction.user.id,
          module: 'ShopHandler',
          function: 'handleShopSelection'
        });

        await interaction.editReply({
          embeds: [{
            title: '🏪 MixxShop',
            description: `Tính năng đang phát triển...`,
            color: 0x00FF00
          }],
          components: []
        });
      }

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
          embeds: [{
            title: '❌ Lỗi',
            description: 'Không thể tải sản phẩm.',
            color: 0xFF0000
          }],
          components: []
        });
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

      // Parse category from embed title (format: "Cửa hàng MixxShop - [Category]")
      const embedTitle = interaction.message.embeds[0]?.title || '';
      const categoryNameMatch = embedTitle.match(/Cửa hàng MixxShop - (.+)/);
      const categoryName = categoryNameMatch ? categoryNameMatch[1] : 'MixxShop';

      // Get category and subcategories info
      const categoriesResult = await shopService.getCategories();
      if (!categoriesResult.success) {
        await interaction.editReply({
          embeds: [{
            title: '❌ Lỗi',
            description: 'Không thể tải danh mục.',
            color: 0xFF0000
          }],
          components: []
        });
        return;
      }

      const category = categoriesResult.categories.find(cat =>
        cat.name.toLowerCase() === categoryName.toLowerCase()
      );

      if (!category) {
        await interaction.editReply({
          embeds: [{
            title: '❌ Lỗi',
            description: 'Không tìm thấy danh mục.',
            color: 0xFF0000
          }],
          components: []
        });
        return;
      }

      // Get subcategories for this category
      const subcategoriesResult = await shopService.getSubcategories(category._id);
      if (!subcategoriesResult.success) {
        await interaction.editReply({
          embeds: [{
            title: '❌ Lỗi',
            description: 'Không thể tải danh mục con.',
            color: 0xFF0000
          }],
          components: []
        });
        return;
      }

      const subcategories = subcategoriesResult.subcategories;
      const selectedSubcategory = subcategories.find(sub => sub._id === subcategoryId);
      const subcategoryName = selectedSubcategory ? selectedSubcategory.name : 'Sản phẩm';

      // Create embed
      const embed = createShopEmbed(products, categoryName, subcategoryName, 1, totalPages);

      // Create components: subcategory select + navigation buttons
      const subcategorySelect = this.createSubcategorySelect(subcategories, subcategoryId);
      const navigationButtons = totalPages > 1 ? this.createShopNavigationButtons(1, totalPages) : [];

      const components = [...subcategorySelect, ...navigationButtons];

      await interaction.editReply({
        embeds: [embed],
        components: components
      });

      logger.info('Subcategory selection handled', {
        subcategoryId,
        productsCount: products.length,
        userId: interaction.user.id,
        module: 'ShopHandler',
        function: 'handleSubcategorySelection'
      });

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
      const result = await shopService.executePurchase(userId, productCode, quantity);

      if (result.success) {
        const { product, quantity: qty, totalCost, newBalance } = result.data;
        const successEmbed = createBuySuccessEmbed(product, qty, totalCost, newBalance);

        await interaction.editReply({
          embeds: [successEmbed],
          components: []
        });
      } else {
        const errorEmbed = getShopErrorEmbed(result.error, result.data);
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

      const cancelEmbed = {
        title: '❌ Đã hủy',
        description: 'Đơn hàng đã được hủy.',
        color: 0xFFA500
      };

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
   * Handle inventory navigation
   * @param {Interaction} interaction - Button interaction
   * @param {string} customId - Custom ID
   * @returns {Promise<boolean>}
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
      return true;
    }

    try {
      const parts = customId.split('_');
      const action = parts[2]; // nav action

      logger.info('Inventory navigation handled', {
        action,
        userId: interaction.user.id,
        module: 'ShopHandler',
        function: 'handleInventoryNavigation'
      });

      // Update embed with new page
      await interaction.editReply({
        embeds: [{
          title: '🎒 Balo',
          description: 'Inventory navigation feature coming soon!',
          color: 0x0099FF
        }],
        components: []
      });

      return true;
    } catch (error) {
      logger.error('Error handling inventory navigation', error, {
        customId,
        userId: interaction.user?.id,
        module: 'ShopHandler',
        function: 'handleInventoryNavigation'
      });

      return true;
    }
  }

  /**
   * Handle inventory selection
   * @param {Interaction} interaction - Select menu interaction
   * @param {string} customId - Custom ID
   * @returns {Promise<boolean>}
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
      const selectedValue = interaction.values[0];

      logger.info('Inventory selection handled', {
        selectedValue,
        userId: interaction.user.id,
        module: 'ShopHandler',
        function: 'handleInventorySelection'
      });

      // Update embed based on selection
      await interaction.editReply({
        embeds: [{
          title: '🎒 Balo',
          description: `Selected category: ${selectedValue}`,
          color: 0x0099FF
        }],
        components: []
      });

      return true;
    } catch (error) {
      logger.error('Error handling inventory selection', error, {
        customId,
        userId: interaction.user?.id,
        module: 'ShopHandler',
        function: 'handleInventorySelection'
      });

      return true;
    }
  }

  /**
   * Create shop navigation buttons
   * @param {number} currentPage - Current page
   * @param {number} totalPages - Total pages
   * @returns {Array} Action rows
   */
  createShopNavigationButtons(currentPage, totalPages) {
    if (totalPages <= 1) return [];

    const components = [];
    const navButtons = [];

    // First page button
    navButtons.push(
      new ButtonBuilder()
        .setCustomId('shop_nav_first')
        .setLabel('⏪ Đầu')
        .setStyle(ButtonStyle.Secondary)
        .setDisabled(currentPage === 1)
    );

    // Previous page button
    navButtons.push(
      new ButtonBuilder()
        .setCustomId('shop_nav_prev')
        .setLabel('⬅️ Trước')
        .setStyle(ButtonStyle.Secondary)
        .setDisabled(currentPage === 1)
    );

    // Next page button
    navButtons.push(
      new ButtonBuilder()
        .setCustomId('shop_nav_next')
        .setLabel('Tiếp ➡️')
        .setStyle(ButtonStyle.Secondary)
        .setDisabled(currentPage === totalPages)
    );

    // Last page button
    navButtons.push(
      new ButtonBuilder()
        .setCustomId('shop_nav_last')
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
      return new StringSelectMenuOptionBuilder()
        .setLabel(subcategory.name)
        .setValue(`shop_select_subcategory_${subcategory._id}`)
        .setDefault(subcategory._id === defaultSubcategoryId);
    });

    const selectMenu = new StringSelectMenuBuilder()
      .setCustomId('shop_subcategory_select')
      .setPlaceholder('Chọn danh mục con')
      .addOptions(options);

    return [new ActionRowBuilder().addComponents(selectMenu)];
  }
}

export const shopHandler = new ShopHandler();
