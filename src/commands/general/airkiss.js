import { createErrorEmbed, createSuccessEmbed } from '../../utils/createEmbed.js';
import { MESSAGES } from './utils/messages.js';
import { logger } from '../../utils/logger.js';

export default {
  name: 'airkiss',
  aliases: [],
  description: 'Gửi một nụ hôn gió tới người được tag',

  async execute(message) {
    try {
      const targetUser = message.mentions.users.first();
      const author = message.author;

      const isSelf = !targetUser || targetUser.id === author.id;

      const description = isSelf
        ? MESSAGES.AIRKISS.SUCCESS.DESCRIPTION_SELF(author.id)
        : MESSAGES.AIRKISS.SUCCESS.DESCRIPTION_TARGET(author.id, targetUser.id);

      const imageUrl = 'https://c.tenor.com/0cQXWfpW-lUAAAAd/tenor.gif';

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
      logger.error('Lỗi lệnh airkiss', error, {
        module: 'AirkissCommand',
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
