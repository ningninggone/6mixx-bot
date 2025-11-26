/**
 * Balo Command
 * Command for displaying user's inventory/balo (matching old format)
 */

import { shopService } from '../ShopService.js';
import { getShopErrorEmbed } from '../messages.js';
import { logger } from '../../../../shared/utils/logger.js';
import { MIXXCOIN_EMOJI } from '../../../../shared/constants/emojis.js';

/**
 * Execute balo command
 * @param {Message} message - Discord message
 * @param {Array} args - Command arguments
 */
async function executeBaloCommand(message, args) {
  try {
    // Shop không tracking inventory, luôn hiển thị empty
    await showBaloCategories(message);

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

  // Shop không tracking inventory, luôn hiển thị empty
  const balanceResult = await shopService.getUserBalance(userId);
  const balance = balanceResult.success ? balanceResult.balance : 0;

  const embed = createEmptyBaloEmbed(balance);
  await message.reply({ embeds: [embed] });

  logger.info('Balo displayed (no inventory tracking)', {
    userId,
    balance,
    module: 'BaloCommand',
    function: 'showBaloCategories'
  });
}


/**
 * Create empty balo embed (matching old format)
 * @param {number} balance - User balance
 * @returns {Object} Embed data
 */
function createEmptyBaloEmbed(balance) {
  return {
    title: '🎒 Balo trống',
    description: `Bạn chưa có sản phẩm nào trong balo!\n\n💰 Số dư hiện tại: **${balance.toLocaleString()}** ${MIXXCOIN_EMOJI}\n\nSử dụng lệnh \`.shop\` để mua sản phẩm.`,
    color: 0xFFA500
  };
}

// Export command
export default {
  name: 'balo',
  aliases: ['inventory', 'inv'],
  description: 'Hiển thị balo/inventory của bạn',
  usage: '!balo [danh mục]',

  execute: executeBaloCommand
};
