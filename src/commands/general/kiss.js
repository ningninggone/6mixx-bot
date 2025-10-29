import { EmbedBuilder } from 'discord.js';

export default {
  name: 'kiss',
  description: 'Gửi một nụ hôn tới người được tag',

  async execute(message) {
    try {
      // Kiểm tra có mention user không
      const targetUser = message.mentions.users.first();
      if (!targetUser) {
        return message.reply(
          '❌ Bạn cần tag người muốn gửi nụ hôn!\nCách dùng: `m.kiss @người_dùng`'
        );
      }

      // Không cho phép kiss chính mình
      if (targetUser.id === message.author.id) {
        return message.reply('❌ Bạn không thể gửi nụ hôn cho chính mình!');
      }

      // Tạo embed với tiêu đề và gif
      const embed = new EmbedBuilder()
        .setColor('#FF69B4')
        .setTitle('Nụ hôn ngọt ngào!')
        .setDescription(
          `<@${message.author.id}> đã trao một nụ hôn nồng cháy cho <@${targetUser.id}>`
        )
        .setImage('https://c.tenor.com/Np8Pqe5K_8QAAAAd/tenor.gif');

      await message.delete().catch(() => {});
      await message.channel.send({ embeds: [embed] });
    } catch (error) {
      console.error('[KissCommandError]:', error);
      await message.reply('❌ Có lỗi xảy ra khi gửi nụ hôn!');
    }
  },
};
