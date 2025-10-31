import { EmbedBuilder } from 'discord.js';
import { createErrorEmbed } from '../../utils/createEmbed.js';

export default {
  name: 'kiss',
  description: 'Gửi một nụ hôn gió tới người được tag',

  async execute(message) {
    try {
      const targetUser = message.mentions.users.first();
      const author = message.author;

      const isSelf = !targetUser || targetUser.id === author.id;

      const text = isSelf
        ? `<@${author.id}> đã tự trao cho chính mình một nụ hôn!`
        : `<@${author.id}> đã trao một nụ hôn nồng cháy cho <@${targetUser.id}>!`;

      const imageUrl = 'https://c.tenor.com/Np8Pqe5K_8QAAAAd/tenor.gif';

      // Tạo embed chỉ chứa hình ảnh (không có mô tả)
      const embed = new EmbedBuilder().setColor('#FF69B4').setImage(imageUrl);

      await message.delete().catch(() => {});
      await message.channel.send({
        content: text, // phần mô tả, có ping thật
        embeds: [embed], // phần hình ảnh
        allowedMentions: { parse: ['users'] },
      });
    } catch (error) {
      console.error('❌ Lỗi lệnh kiss:', error);
      const errorEmbed = createErrorEmbed(
        'Có lỗi xảy ra!',
        'Vui lòng thử lại hoặc liên hệ Quản Trị Viên nếu lỗi vẫn tiếp tục.'
      );
      await message.reply({ embeds: [errorEmbed] });
    }
  },
};
