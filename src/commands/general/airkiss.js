import { createErrorEmbed, createSuccessEmbed } from '../../utils/createEmbed.js';
import { GENERAL_MESSAGES } from '../../messages/general.js';

export default {
  name: 'airkiss',
  description: 'Gửi một nụ hôn gió tới người được tag',

  async execute(message) {
    try {
      const targetUser = message.mentions.users.first();
      const author = message.author;

      const isSelf = !targetUser || targetUser.id === author.id;

      const description = isSelf
        ? GENERAL_MESSAGES.AIRKISS.SUCCESS.DESCRIPTION_SELF(author.id)
        : GENERAL_MESSAGES.AIRKISS.SUCCESS.DESCRIPTION_TARGET(
            author.id,
            targetUser.id
          );

      const imageUrl = 'https://c.tenor.com/0cQXWfpW-lUAAAAd/tenor.gif';

      const baseEmbed = createSuccessEmbed({
        title: GENERAL_MESSAGES.AIRKISS.SUCCESS.TITLE,
        description: description,
      });

      // Add image since createEmbed doesn't support image option
      const embed = baseEmbed.setImage(imageUrl);

      await message.delete().catch(() => {});
      await message.channel.send({
        embeds: [embed],
        allowedMentions: { parse: ['users'] },
      });
    } catch (error) {
      console.error('❌ Lỗi lệnh airkiss:', error);
      const errorEmbed = createErrorEmbed({
        title: GENERAL_MESSAGES.SYSTEM.ERROR.TITLE,
        description: GENERAL_MESSAGES.SYSTEM.ERROR.DESCRIPTION,
      });
      await message.reply({ embeds: [errorEmbed] });
    }
  },
};
