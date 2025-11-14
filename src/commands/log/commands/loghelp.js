import { createErrorEmbed, createInfoEmbed } from '../../../utils/createEmbed.js';
import { LOG_MESSAGES } from '../utils/messages.js';

export default {
  name: 'loghelp',
  aliases: ['lh', 'logh'],
  description: 'Hiển thị hướng dẫn thiết lập hệ thống log',

  async execute(message) {
    try {
      const prefix = process.env.DEFAULT_PREFIX ?? '.';

      const embed = createInfoEmbed({
        title: LOG_MESSAGES.HELP.TITLE,
        description: LOG_MESSAGES.HELP.DESCRIPTION,
        fields: [
          {
            name: LOG_MESSAGES.HELP.SECTIONS.SETUP.NAME,
            value: LOG_MESSAGES.HELP.SECTIONS.SETUP.VALUE(prefix),
            inline: false
          },
          {
            name: LOG_MESSAGES.HELP.SECTIONS.USAGE.NAME,
            value: LOG_MESSAGES.HELP.SECTIONS.USAGE.VALUE,
            inline: false
          },
          {
            name: LOG_MESSAGES.HELP.SECTIONS.EXAMPLES.NAME,
            value: LOG_MESSAGES.HELP.SECTIONS.EXAMPLES.VALUE(prefix),
            inline: false
          }
        ]
      });

      await message.reply({ embeds: [embed] });
    } catch (error) {
      console.error('[LOGHELP] Command error:', error);
      const errorEmbed = createErrorEmbed(LOG_MESSAGES.ERRORS.SYSTEM_ERROR);
      await message.reply({ embeds: [errorEmbed] });
    }
  }
};

