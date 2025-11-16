import { createInfoEmbed } from '../../../utils/createEmbed.js';
import { shopService } from '../services/index.js';
import { COIN_CONFIG } from '../utils/config.js';
import { COIN_MESSAGES } from '../utils/messages.js';

export default {
  name: 'shop',
  aliases: ['cuahang'],
  description: 'Hiển thị cửa hàng album',

  async execute(message) {
    try {
      // Get all albums from shop service
      const albums = shopService.getAllAlbums();

      // Create album list
      const albumList = albums
        .map(album => {
          const price = album.value.toLocaleString();
          return `${album.emoji} **${album.name}**\n\`${album.id}\` - **${price}** ${COIN_CONFIG.EMOJI_MIXX_COIN}`;
        })
        .join('\n\n');

      // Get upgrade packages
      const { UPGRADE_PACKAGES } = await import('../../../database/data/shop.js');
      const upgradeList = Object.values(UPGRADE_PACKAGES)
        .map(upgrade => {
          const price = upgrade.cost.toLocaleString();
          return `🔥 **${upgrade.name}**\n\`${upgrade.id}\` - **${price}** ${COIN_CONFIG.EMOJI_MIXX_COIN}`;
        })
        .join('\n\n');

      const embed = createInfoEmbed({
        title: COIN_MESSAGES.INFO.SHOP.TITLE,
        description: COIN_MESSAGES.INFO.SHOP.DESCRIPTION(albumList),
        fields: [
          {
            name: '🎯 GÓI NÂNG CẤP COIN',
            value: upgradeList + '\n\n**💡 Mua upgrade để tăng % coin nhận được từ tất cả nguồn!**',
            inline: false
          },
          {
            name: COIN_MESSAGES.INFO.SHOP.NOTES_FIELD.NAME,
            value:
              COIN_MESSAGES.INFO.SHOP.NOTES_FIELD.VALUE +
              '\n\n**⚠️ Upgrade:** Chỉ có thể mua 1 lần, không thể mua lại hoặc mua thấp hơn.',
            inline: false
          }
        ]
      });

      await message.reply({ embeds: [embed] });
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
