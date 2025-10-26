import { EmbedBuilder } from 'discord.js';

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
          .setImage(avatarURL)
          .setFooter({
            text: `Yêu cầu bởi ${message.author.tag}`,
            iconURL: message.author.displayAvatarURL(),
          })
          .setTimestamp();

        embeds.push(embed);
      }

      await message.reply({ embeds });
    } catch (error) {
      console.error('[AvatarCommandError]:', error);
      await message.reply('❌ Có lỗi xảy ra khi lấy avatar!');
    }
  },
};
