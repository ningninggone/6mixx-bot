import { EmbedBuilder } from 'discord.js';
import { createErrorEmbed } from '../../utils/createEmbed.js';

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
          .setTitle(`Avatar của ${user.tag}`)
          .setImage(avatarURL);

        embeds.push(embed);
      }

      await message.reply({ embeds });
    } catch (error) {
      console.error('❌ Lỗi lệnh avatar:', error);
      const errorEmbed = createErrorEmbed(
        'Có lỗi xảy ra!',
        'Vui lòng thử lại hoặc liên hệ Quản Trị Viên nếu lỗi vẫn tiếp tục.'
      );
      await message.reply({ embeds: [errorEmbed] });
    }
  },
};
