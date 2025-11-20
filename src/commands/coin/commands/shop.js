import { createInfoEmbed } from '../../../utils/createEmbed.js';
import { shopService } from '../services/index.js';
import { cacheRepository } from '../repositories/index.js';
import { COIN_CONFIG } from '../utils/config.js';
import { COIN_MESSAGES } from '../utils/messages.js';
import { logger } from '../../../utils/logger.js';

/**
 * Show shop selection menu
 */
async function showShopSelection(message) {
  const embed = createInfoEmbed({
    title: '🏪 CỬA HÀNG MIXX',
    description:
      'Chọn loại cửa hàng bạn muốn xem:\n\n' +
      '🖼️ **ALBUMS** - Sưu tập album và nhận vai trò đặc biệt\n' +
      '• Lệnh: `.shop album`\n\n' +
      '🚀 **BOOSTERS** - Nâng cấp khả năng nhận coin\n' +
      '• Lệnh: `.shop booster`\n\n' +
      '💡 Sử dụng lệnh tương ứng để xem chi tiết!',
    fields: [
      {
        name: '🎯 HƯỚNG DẪN',
        value: '• `.shop album` - Xem cửa hàng album\n• `.shop booster` - Xem gói nâng cấp coin',
        inline: false
      }
    ]
  });

  await message.reply({ embeds: [embed] });
}

/**
 * Show albums shop
 */
async function showAlbums(message) {
  const albums = shopService.getAllAlbums();

  // Create a field for each album
  const fields = albums.map(album => {
    const price = album.value.toLocaleString();
    return {
      name: `${album.emoji} ${album.name}`,
      value: `\`${album.id}\` - **${price}** ${COIN_CONFIG.EMOJI_MIXX_COIN}`,
      inline: false
    };
  });

  // Add notes field
  fields.push({
    name: COIN_MESSAGES.INFO.SHOP.NOTES_FIELD.NAME,
    value: COIN_MESSAGES.INFO.SHOP.NOTES_FIELD.VALUE,
    inline: false
  });

  const embed = createInfoEmbed({
    title: '🖼️ CỬA HÀNG ALBUM',
    description: 'Sưu tập album và nhận vai trò đặc biệt trong server!',
    fields: fields
  });

  await message.reply({ embeds: [embed] });
}

/**
 * Show boosters shop
 */
async function showBoosters(message) {
  const { UPGRADE_PACKAGES } = await import('../../../database/data/shop.js');

  // Get user's current multiplier
  let currentMultiplier = cacheRepository.getMultiplier(message.author.id);
  if (currentMultiplier === null) {
    // Nếu không có trong cache, lấy từ database
    const { userRepository } = await import('../repositories/index.js');
    const user = await userRepository.findByUserId(message.author.id);
    currentMultiplier = user?.coinMultiplier || 1.0;
    // Update cache
    cacheRepository.setMultiplier(message.author.id, currentMultiplier);
  }

  // Find current package to calculate effective costs
  const currentPackage = Object.values(UPGRADE_PACKAGES)
    .filter(pkg => pkg.multiplier <= currentMultiplier)
    .sort((a, b) => b.multiplier - a.multiplier)[0];

  const currentPackageCost = currentPackage ? currentPackage.cost : 0;
  const currentBoostPercent = ((currentMultiplier - 1) * 100).toFixed(0);

  // Filter and map upgrade packages (only show higher tiers)
  const fields = Object.values(UPGRADE_PACKAGES)
    .filter(upgrade => upgrade.multiplier > currentMultiplier)
    .map(upgrade => {
      const effectiveCost = upgrade.cost - currentPackageCost;
      const priceDisplay = effectiveCost.toLocaleString();
      return {
        name: `🔥 ${upgrade.name}`,
        value: `\`${upgrade.id}\` - **${priceDisplay}** ${COIN_CONFIG.EMOJI_MIXX_COIN}`,
        inline: false
      };
    });

  // If no upgrades available
  if (fields.length === 0) {
    fields.push({
      name: '🎉 ĐÃ MAX LEVEL',
      value: 'Bạn đã sở hữu gói booster cao nhất rồi!',
      inline: false
    });
  }

  // Add notes field
  fields.push({
    name: '💡 Lưu ý',
    value:
      '- Không thể mua gói thấp hơn hoặc bằng gói hiện tại\n' +
      '- Khi mua gói cao cấp hơn, sẽ tự động nâng cấp từ gói hiện tại',
    inline: false
  });

  const embed = createInfoEmbed({
    title: '🚀 CỬA HÀNG BOOSTER',
    description: `- Nâng cấp khả năng nhận coin \n- (Gói hiện tại: **Cộng Thêm ${currentBoostPercent}%** ${COIN_CONFIG.EMOJI_MIXX_COIN})`,
    fields: fields
  });

  await message.reply({ embeds: [embed] });
}

export default {
  name: 'shop',
  aliases: ['cuahang'],
  description: 'Hiển thị cửa hàng (album/booster)',

  async execute(message, args) {
    try {
      const subCommand = args[0]?.toLowerCase();

      if (!subCommand) {
        return await showShopSelection(message);
      } else if (subCommand === 'album' || subCommand === 'albums') {
        return await showAlbums(message);
      } else if (
        subCommand === 'booster' ||
        subCommand === 'boosters' ||
        subCommand === 'upgrade'
      ) {
        return await showBoosters(message);
      } else {
        // Invalid subcommand - show selection
        return await showShopSelection(message);
      }
    } catch (error) {
      logger.error('Lỗi lệnh shop', error, {
        module: 'ShopCommand',
        function: 'execute',
        user: message.author?.id
      });
      const errorEmbed = createInfoEmbed({
        title: COIN_MESSAGES.INFO.SHOP.ERROR.title,
        description: COIN_MESSAGES.INFO.SHOP.ERROR.description
      });
      await message.reply({ embeds: [errorEmbed] });
    }
  }
};
