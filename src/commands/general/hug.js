import { createErrorEmbed, createSuccessEmbed } from '../../utils/createEmbed.js';
import { MESSAGES } from './utils/messages.js';
import { logger } from '../../utils/logger.js';

export default {
  name: 'hug',
  aliases: [],
  description: 'Gửi một cái ôm tới người được tag',

  async execute(message) {
    try {
      const targetUser = message.mentions.users.first();
      const author = message.author;

      const isSelf = !targetUser || targetUser.id === author.id;

      const description = isSelf
        ? MESSAGES.HUG.SUCCESS.DESCRIPTION_SELF(author.id)
        : MESSAGES.HUG.SUCCESS.DESCRIPTION_TARGET(author.id, targetUser.id);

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
      logger.error('Lỗi lệnh hug', error, {
        module: 'HugCommand',
        function: 'execute',
        user: message.author?.id
      });
      const errorEmbed = createErrorEmbed({
        title: MESSAGES.SYSTEM.ERROR.TITLE,
        description: MESSAGES.SYSTEM.ERROR.DESCRIPTION
      });
      await message.reply({ embeds: [errorEmbed] });
    }
  }
};
