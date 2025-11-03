import { createErrorEmbed, createInfoEmbed } from '../../utils/createEmbed.js';
import { TV_MESSAGES } from '../../messages/tempvoice.js';

export default {
  name: 'voicehelp',
  aliases: ['vh', 'voicecommands'],
  description: 'Hiển thị hướng dẫn hệ thống Temp Voice',

  async execute(message) {
    try {
      const embed = createInfoEmbed({
        title: TV_MESSAGES.HELP.MAIN_TITLE,
        description: TV_MESSAGES.HELP.MAIN_DESCRIPTION,
        fields: [
          {
            name: TV_MESSAGES.HELP.SECTIONS.MANAGEMENT.NAME,
            value: TV_MESSAGES.HELP.SECTIONS.MANAGEMENT.VALUE,
            inline: false,
          },
          {
            name: TV_MESSAGES.HELP.SECTIONS.USAGE.NAME,
            value: TV_MESSAGES.HELP.SECTIONS.USAGE.VALUE,
            inline: false,
          },
        ],
      });

      await message.reply({ embeds: [embed] });
    } catch (error) {
      console.error('❌ Lỗi lệnh voicehelp:', error);
      const errorEmbed = createErrorEmbed(TV_MESSAGES.ERRORS.LOAD_FAILED);
      await message.reply({ embeds: [errorEmbed] });
    }
  },
};
