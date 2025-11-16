import { createErrorEmbed, createSuccessEmbed } from '../../utils/createEmbed.js';
import { MESSAGES } from './utils/messages.js';

export default {
  name: 'kiss',
  aliases: [],
  description: 'Gửi một nụ hôn gió tới người được tag',

  async execute(message) {
    try {
      const targetUser = message.mentions.users.first();
      const author = message.author;

      const isSelf = !targetUser || targetUser.id === author.id;

      const description = isSelf
        ? MESSAGES.KISS.SUCCESS.DESCRIPTION_SELF(author.id)
        : MESSAGES.KISS.SUCCESS.DESCRIPTION_TARGET(author.id, targetUser.id);

      const imageUrl = 'https://c.tenor.com/Np8Pqe5K_8QAAAAd/tenor.gif';

      const baseEmbed = createSuccessEmbed({
        description: description
      });

      // Add image since createEmbed doesn't support image option
      const embed = baseEmbed.setImage(imageUrl);

      await message.delete().catch(() => {});
      await message.channel.send({
        embeds: [embed],
        allowedMentions: { parse: ['users'] }
      });
    } catch (error) {
      console.error('❌ Lỗi lệnh kiss:', error);
      const errorEmbed = createErrorEmbed({
        title: MESSAGES.SYSTEM.ERROR.TITLE,
        description: MESSAGES.SYSTEM.ERROR.DESCRIPTION
      });
      await message.reply({ embeds: [errorEmbed] });
    }
  }
};
