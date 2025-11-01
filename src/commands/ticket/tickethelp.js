import { createErrorEmbed, createInfoEmbed } from '../../utils/createEmbed.js';
import { MESSAGES } from '../../messages/ticket.js';

export default {
  name: 'tickethelp',
  aliases: ['th', 'ticketh'],
  description: 'Hiển thị danh sách lệnh của hệ thống ticket',

  async execute(message) {
    try {
      const embed = createInfoEmbed({
        title: MESSAGES.HELP.MAIN_TITLE,
        description: MESSAGES.HELP.MAIN_DESCRIPTION,
        fields: [
          {
            name: MESSAGES.HELP.SECTIONS.SETUP.NAME,
            value: MESSAGES.HELP.SECTIONS.SETUP.VALUE,
            inline: false,
          },
          {
            name: MESSAGES.HELP.SECTIONS.MANAGEMENT.NAME,
            value: MESSAGES.HELP.SECTIONS.MANAGEMENT.VALUE,
            inline: false,
          },
          {
            name: MESSAGES.HELP.SECTIONS.USAGE.NAME,
            value: MESSAGES.HELP.SECTIONS.USAGE.VALUE,
            inline: false,
          },
        ],
      });

      await message.reply({ embeds: [embed] });
    } catch (error) {
      console.error('❌ Lỗi lệnh tickethelp:', error);
      const errorEmbed = createErrorEmbed(MESSAGES.ERRORS.CANNOT_LOAD_LIST);
      await message.reply({ embeds: [errorEmbed] });
    }
  },
};
