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
      '🚀 **BOOSTERS** - Nâng cấp coin multiplier\n' +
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

  const albumList = albums
    .map(album => {
      const price = album.value.toLocaleString();
      return `${album.emoji} **${album.name}**\n\`${album.id}\` - **${price}** ${COIN_CONFIG.EMOJI_MIXX_COIN}`;
    })
    .join('\n\n');

  const embed = createInfoEmbed({
    title: '🖼️ CỬA HÀNG ALBUM',
    description: COIN_MESSAGES.INFO.SHOP.DESCRIPTION(albumList),
    fields: [
      {
        name: COIN_MESSAGES.INFO.SHOP.NOTES_FIELD.NAME,
        value: COIN_MESSAGES.INFO.SHOP.NOTES_FIELD.VALUE,
        inline: false
      }
    ]
  });

  await message.reply({ embeds: [embed] });
}

/**
 * Show boosters shop
 */
async function showBoosters(message) {
  const { UPGRADE_PACKAGES } = await import('../../../database/data/shop.js');
  const upgradeList = Object.values(UPGRADE_PACKAGES)
    .map(upgrade => {
      const price = upgrade.cost.toLocaleString();
      return `🔥 **${upgrade.name}**\n\`${upgrade.id}\` - **${price}** ${COIN_CONFIG.EMOJI_MIXX_COIN}`;
    })
    .join('\n\n');

  const embed = createInfoEmbed({
    title: '🚀 CỬA HÀNG BOOSTER',
    description: 'Nâng cấp khả năng nhận coin từ tất cả nguồn!',
    fields: [
      {
        name: '🎯 GÓI NÂNG CẤP COIN',
        value: upgradeList + '\n\n**💡 Mua upgrade để tăng % coin nhận được từ chat và game!**',
        inline: false
      },
      {
        name: '⚠️ LƯU Ý',
        value:
          '• Chỉ có thể mua 1 lần\n• Không thể mua lại hoặc mua thấp hơn\n• Hiệu ứng áp dụng cho tất cả nguồn coin',
        inline: false
      }
    ]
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
