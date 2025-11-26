/**
 * VIP Command
 * Main command for VIP upgrade system
 */

import { vipService } from '../VipService.js';
import { createVipListEmbed } from '../messages.js';
import { vipHandler } from '../VipHandler.js';
import { VIP_CONFIG } from '../config.js';
import { EMBED_COLOR } from '../../../../shared/constants/colors.js';
import { logger } from '../../../../shared/utils/logger.js';

/**
 * Create error embed
 * @param {string} description - Error description
 * @returns {Object} Error embed
 */
const createErrorEmbed = (description) => ({
  title: 'Lỗi hệ thống',
  description,
  color: EMBED_COLOR.ERROR
});

/**
 * Execute VIP command
 * @param {Message} message - Discord message
 */
async function executeVipCommand(message) {
  try {
    const userId = message.author.id;

    // Get VIP upgrade info
    const vipInfo = await vipService.getVipUpgradeInfo(userId);
    if (!vipInfo.success) {
      await message.reply({ embeds: [createErrorEmbed('Có lỗi xảy ra khi tải thông tin VIP!')] });
      return;
    }

    // Get initial paginated data
    const paginatedData = vipService.getPaginatedVipLevels(
      vipInfo.currentLevel,
      1,
      VIP_CONFIG.ITEMS_PER_PAGE
    );

    if (!paginatedData.success) {
      await message.reply({ embeds: [createErrorEmbed('Có lỗi xảy ra khi tải danh sách VIP!')] });
      return;
    }

    // Create embed and components
    const vipFields = vipHandler.createVipFields(paginatedData.vipLevels, vipInfo.currentLevel);
    const embed = createVipListEmbed(vipFields, paginatedData.pagination.currentPage, paginatedData.pagination.totalPages);
    const components = vipHandler.createVipComponents(paginatedData.pagination, userId, vipInfo.availableUpgrades);

    await message.reply({
      embeds: [embed],
      components: components
    });

    logger.info('VIP command executed successfully', {
      userId,
      currentVipLevel: vipInfo.currentLevel,
      availableUpgrades: vipInfo.availableUpgrades.length,
      module: 'VipCommand',
      function: 'executeVipCommand'
    });

  } catch (error) {
    logger.error('Critical error in VIP command', error, {
      userId: message.author?.id,
      module: 'VipCommand',
      function: 'executeVipCommand'
    });

    await message.reply({ embeds: [createErrorEmbed('Có lỗi xảy ra khi tải thông tin VIP!')] }).catch(() => {});
  }
}

// Export command
export default {
  name: 'vip',
  aliases: ['vipupgrade', 'nangcapvip'],
  description: 'Hiển thị và nâng cấp VIP',
  usage: '!vip',

  execute: executeVipCommand
};
