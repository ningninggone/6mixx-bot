import { createInfoEmbed } from '../../../utils/createEmbed.js';
import { shopService } from '../services/index.js';
import { COIN_CONFIG } from '../utils/config.js';
import { COIN_MESSAGES } from '../utils/messages.js';

export default {
  name: 'shop',
  aliases: ['s', 'muahang', 'store', 'cuahang', 'ch'],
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

      const embed = createInfoEmbed({
        title: COIN_MESSAGES.INFO.SHOP.TITLE,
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
