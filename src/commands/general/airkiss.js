import { EmbedBuilder } from 'discord.js';
import { createErrorEmbed } from '../../utils/createEmbed.js';

export default {
  name: 'airkiss',
  description: 'Gửi một nụ hôn gió tới người được tag',

  async execute(message) {
    try {
      const targetUser = message.mentions.users.first();
      const author = message.author;

      const isSelf = !targetUser || targetUser.id === author.id;

      const text = isSelf
        ? `<@${author.id}> đã gửi một nụ hôn gió cho chính mình!`
        : `<@${author.id}> đã gửi một nụ hôn gió nhẹ nhàng tới <@${targetUser.id}>!`;

      const imageUrl = 'https://c.tenor.com/0cQXWfpW-lUAAAAd/tenor.gif';

      // Tạo embed chỉ chứa hình ảnh (không có mô tả)
      const embed = new EmbedBuilder().setColor('#FF69B4').setImage(imageUrl);

      await message.delete().catch(() => {});
      await message.channel.send({
        content: text, // phần mô tả, có ping thật
        embeds: [embed], // phần hình ảnh
        allowedMentions: { parse: ['users'] },
      });
    } catch (error) {
      console.error('❌ Lỗi lệnh airkiss:', error);
      const errorEmbed = createErrorEmbed(
        'Có lỗi xảy ra!',
        'Vui lòng thử lại hoặc liên hệ Quản Trị Viên nếu lỗi vẫn tiếp tục.'
      );
      await message.reply({ embeds: [errorEmbed] });
    }
  },
};
