import { createErrorEmbed, createInfoEmbed } from '../../../utils/createEmbed.js';
import { ONLYMEDIA_MESSAGES } from '../utils/messages.js';

export default {
  name: 'onlymediahelp',
  aliases: ['omh', 'omhelp'],
  description: 'Hiển thị danh sách lệnh của hệ thống chỉ được nhắn kèm ảnh/video',

  async execute(message) {
    try {
      const embed = createInfoEmbed({
        title: ONLYMEDIA_MESSAGES.HELP.MAIN_TITLE,
        description: ONLYMEDIA_MESSAGES.HELP.MAIN_DESCRIPTION,
        fields: [
          {
            name: ONLYMEDIA_MESSAGES.HELP.SECTIONS.SETUP.NAME,
            value: ONLYMEDIA_MESSAGES.HELP.SECTIONS.SETUP.VALUE,
            inline: false
          },
          {
            name: ONLYMEDIA_MESSAGES.HELP.SECTIONS.MANAGEMENT.NAME,
            value: ONLYMEDIA_MESSAGES.HELP.SECTIONS.MANAGEMENT.VALUE,
            inline: false
          },
          {
            name: ONLYMEDIA_MESSAGES.HELP.SECTIONS.USAGE.NAME,
            value: ONLYMEDIA_MESSAGES.HELP.SECTIONS.USAGE.VALUE,
            inline: false
          }
        ]
      });

      await message.reply({ embeds: [embed] });
    } catch (error) {
      console.error('[ONLYMEDIAHELP] Command error:', error);
      const errorEmbed = createErrorEmbed(ONLYMEDIA_MESSAGES.ERRORS.CANNOT_LOAD_LIST);
      await message.reply({ embeds: [errorEmbed] });
    }
  }
};

