/**
 * Buy Command
 * Command for purchasing products from the shop
 */

import { shopService } from '../ShopService.js';
import { createBuyConfirmEmbed, getShopErrorEmbed } from '../messages.js';
import { shopHandler } from '../ShopHandler.js';
import { SHOP_CONFIG } from '../config.js';
import { logger } from '../../../../shared/utils/logger.js';

/**
 * Execute buy command
 * @param {Message} message - Discord message
 * @param {Array} args - Command arguments
 */
async function executeBuyCommand(message, args) {
  try {
    const userId = message.author.id;

    // Parse arguments
    const productCode = args[0]?.toUpperCase();
    if (!productCode) {
      const errorEmbed = getShopErrorEmbed('MISSING_PRODUCT_CODE');
      await message.reply({ embeds: [errorEmbed] });
      return;
    }

    // Parse quantity (optional, default 1)
    let quantity = 1;
    if (args[1]) {
      quantity = parseInt(args[1]);
      if (isNaN(quantity) || quantity < 1) {
        const errorEmbed = getShopErrorEmbed('INVALID_QUANTITY');
        await message.reply({ embeds: [errorEmbed] });
        return;
      }
    }

    // Validate purchase
    const validation = await shopService.validatePurchase(userId, productCode, quantity);
    if (!validation.success) {
      const errorEmbed = getShopErrorEmbed(validation.error, validation.data);
      await message.reply({ embeds: [errorEmbed] });
      return;
    }

    const { product, totalCost, userBalance } = validation.data;
    const newBalance = userBalance - totalCost;
    const dailyIncomeIncrease = (product.dailyIncome || 0) * quantity;

    // Create confirmation embed
    const confirmEmbed = createBuyConfirmEmbed(product, quantity, totalCost, userBalance, newBalance, dailyIncomeIncrease);

    // Create confirmation buttons
    const components = shopHandler.createBuyConfirmationButtons(userId, productCode, quantity);

    // Send confirmation message
    const replyMessage = await message.reply({
      embeds: [confirmEmbed],
      components: components
    });

    // Set auto-cancel timeout
    const timeoutId = setTimeout(async () => {
      try {
        const timeoutEmbed = {
          title: '⏰ Hết thời gian',
          description: 'Đơn hàng đã tự động hủy do không xác nhận trong thời gian quy định.',
          color: SHOP_CONFIG.COLORS.WARNING
        };

        await replyMessage.edit({
          embeds: [timeoutEmbed],
          components: []
        });

        shopHandler.shopTimeouts.delete(replyMessage.id);
      } catch (error) {
        logger.warn('Failed to auto-cancel buy confirmation', error, {
          userId,
          productCode,
          messageId: replyMessage.id
        });
      }
    }, SHOP_CONFIG.AUTO_CANCEL_TIMEOUT);

    // Store timeout ID
    shopHandler.shopTimeouts.set(replyMessage.id, timeoutId);

    logger.info('Buy confirmation sent successfully', {
      userId,
      productCode,
      productName: product.name,
      quantity,
      totalCost,
      module: 'BuyCommand',
      function: 'executeBuyCommand'
    });

  } catch (error) {
    logger.error('Critical error in buy command', error, {
      userId: message.author?.id,
      productCode: args[0],
      module: 'BuyCommand',
      function: 'executeBuyCommand'
    });

    const errorEmbed = getShopErrorEmbed('DATABASE_ERROR');
    await message.reply({ embeds: [errorEmbed] }).catch(() => {});
  }
}

// Export command
export default {
  name: 'buy',
  aliases: ['mua'],
  description: 'Mua sản phẩm từ cửa hàng MixxShop',
  usage: '!buy <mã sản phẩm> [số lượng]',

  execute: executeBuyCommand
};
