import { createErrorEmbed, createInfoEmbed } from '../../../utils/createEmbed.js';
import { ONLYMEDIA_MESSAGES } from '../utils/messages.js';
import { logger } from '../../../utils/logger.js';

export default {
  name: 'onlymediahelp',
  aliases: ['omh'],
  description: 'Hiển thị danh sách lệnh của hệ thống chỉ được nhắn kèm ảnh/video',

  async execute(message) {
    try {
      const embed = createInfoEmbed({
        title: ONLYMEDIA_MESSAGES.HELP.MAIN_TITLE,
        fields: [
          {
            name: ONLYMEDIA_MESSAGES.HELP.SECTIONS.HELP_COMMANDS.NAME,
            value: ONLYMEDIA_MESSAGES.HELP.SECTIONS.HELP_COMMANDS.VALUE(),
            inline: false
          },
          {
            name: ONLYMEDIA_MESSAGES.HELP.SECTIONS.RULES.NAME,
            value: ONLYMEDIA_MESSAGES.HELP.SECTIONS.RULES.VALUE,
            inline: false
          }
        ]
      });

      await message.reply({ embeds: [embed] });
    } catch (error) {
      logger.error('[ONLYMEDIAHELP] Command error', error, {
        module: 'OnlyMediaHelpCommand',
        function: 'execute',
        user: message.author?.id
      });
      const errorEmbed = createErrorEmbed(ONLYMEDIA_MESSAGES.ERRORS.CANNOT_LOAD_LIST);
      await message.reply({ embeds: [errorEmbed] });
    }
  }
};

