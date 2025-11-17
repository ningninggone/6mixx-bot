import { createInfoEmbed } from '../../../utils/createEmbed.js';
import { shopService } from '../services/index.js';
import { COIN_CONFIG } from '../utils/config.js';
import { COIN_MESSAGES } from '../utils/messages.js';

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

  // Create a field for each upgrade package
  const fields = Object.values(UPGRADE_PACKAGES).map(upgrade => {
    const price = upgrade.cost.toLocaleString();
    return {
      name: `🔥 ${upgrade.name}`,
      value: `\`${upgrade.id}\` - **${price}** ${COIN_CONFIG.EMOJI_MIXX_COIN}`,
      inline: false
    };
  });

  // Add notes field
  fields.push({
    name: 'Lưu ý',
    value:
      '- Không thể mua gói thấp hơn gói hiện tại.\n- Khi mua gói cao cấp hơn, gói hiện tại sẽ bị xóa và tự động nâng cấp lên.',
    inline: false
  });

  const embed = createInfoEmbed({
    title: '🚀 CỬA HÀNG BOOSTER',
    description: 'Nâng cấp khả năng nhận coin từ các nguồn như nhắn tin, confession và nối từ.',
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
      console.error('❌ Lỗi lệnh shop:', error);
      const errorEmbed = createInfoEmbed({
        title: COIN_MESSAGES.INFO.SHOP.ERROR.TITLE,
        description: COIN_MESSAGES.INFO.SHOP.ERROR.DESCRIPTION
      });
      await message.reply({ embeds: [errorEmbed] });
    }
  }
};
