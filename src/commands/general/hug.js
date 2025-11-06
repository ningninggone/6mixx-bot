import { createErrorEmbed, createSuccessEmbed } from '../../utils/createEmbed.js';
import { GENERAL_MESSAGES } from '../../messages/general.js';

export default {
  name: 'hug',
  description: 'Gửi một cái ôm tới người được tag',

  async execute(message) {
    try {
      const targetUser = message.mentions.users.first();
      const author = message.author;

      const isSelf = !targetUser || targetUser.id === author.id;

      const description = isSelf
        ? GENERAL_MESSAGES.HUG.SUCCESS.DESCRIPTION_SELF(author.id)
        : GENERAL_MESSAGES.HUG.SUCCESS.DESCRIPTION_TARGET(author.id, targetUser.id);

      const imageUrl = isSelf
        ? 'https://c.tenor.com/y0XD7DSunWcAAAAd/tenor.gif'
        : 'https://c.tenor.com/b6yV6K_3QIAAAAAd/tenor.gif';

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
      console.error('❌ Lỗi lệnh hug:', error);
      const errorEmbed = createErrorEmbed({
        title: GENERAL_MESSAGES.SYSTEM.ERROR.TITLE,
        description: GENERAL_MESSAGES.SYSTEM.ERROR.DESCRIPTION
      });
      await message.reply({ embeds: [errorEmbed] });
    }
  }
};
