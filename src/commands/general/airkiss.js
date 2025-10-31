import { EmbedBuilder } from 'discord.js';
import { createErrorEmbed } from '../../utils/createEmbed.js';
import { GENERAL_MESSAGES } from './messages.js';

export default {
  name: 'airkiss',
  description: 'Gửi một nụ hôn gió tới người được tag',

  async execute(message) {
    try {
      const targetUser = message.mentions.users.first();
      const author = message.author;

      const isSelf = !targetUser || targetUser.id === author.id;

      const text = isSelf
        ? GENERAL_MESSAGES.AIRKISS.TEXT.SELF(author.id)
        : GENERAL_MESSAGES.AIRKISS.TEXT.TARGET(author.id, targetUser.id);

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
      const errorEmbed = createErrorEmbed({
        title: GENERAL_MESSAGES.SYSTEM.ERROR.TITLE,
        description: GENERAL_MESSAGES.SYSTEM.ERROR.DESCRIPTION
      });
      await message.reply({ embeds: [errorEmbed] });
    }
  },
};
