import { EmbedBuilder } from 'discord.js';
import { createErrorEmbed } from '../../utils/createEmbed.js';
import { GENERAL_MESSAGES } from './messages.js';

export default {
  name: 'avatar',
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
          extension: 'png',
        });

        const embed = new EmbedBuilder()
          .setColor('#00ADEF')
          .setTitle(GENERAL_MESSAGES.AVATAR.TITLE(user.tag))
          .setImage(avatarURL);

        embeds.push(embed);
      }

      await message.reply({ embeds });
    } catch (error) {
      console.error('❌ Lỗi lệnh avatar:', error);
      const errorEmbed = createErrorEmbed({
        title: GENERAL_MESSAGES.SYSTEM.ERROR.TITLE,
        description: GENERAL_MESSAGES.SYSTEM.ERROR.DESCRIPTION
      });
      await message.reply({ embeds: [errorEmbed] });
    }
  },
};
