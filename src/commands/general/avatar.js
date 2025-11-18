import { createErrorEmbed, createInfoEmbed } from '../../utils/createEmbed.js';
import { MESSAGES } from './utils/messages.js';
import { logger } from '../../utils/logger.js';

export default {
  name: 'avatar',
  aliases: [],
  description: 'Hiển thị avatar của bạn hoặc người được tag',

  async execute(message) {
    try {
      const users = message.mentions.users.size
        ? message.mentions.users
        : new Map([[message.author.id, message.author]]);

      const embeds = [];

      for (const [, user] of users) {
        const avatarURL = user.displayAvatarURL({
          size: 4096,
          dynamic: true,
          extension: 'png'
        });

        const baseEmbed = createInfoEmbed({
          description: MESSAGES.AVATAR.DISPLAYED.DESCRIPTION(user.id)
        });

        // Add image using EmbedBuilder method since createEmbed doesn't support image
        const embed = baseEmbed.setImage(avatarURL);

        embeds.push(embed);
      }

      await message.reply({ embeds });
    } catch (error) {
      logger.error('Lỗi lệnh avatar', error, {
        module: 'AvatarCommand',
        function: 'execute',
        user: message.author?.id
      });
      const errorEmbed = createErrorEmbed({
        title: MESSAGES.SYSTEM.ERROR.TITLE,
        description: MESSAGES.SYSTEM.ERROR.DESCRIPTION
      });
      await message.reply({ embeds: [errorEmbed] });
    }
  }
};
