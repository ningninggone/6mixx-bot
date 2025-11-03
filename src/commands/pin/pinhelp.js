import { createErrorEmbed, createInfoEmbed } from '../../utils/createEmbed.js';
import { PIN_MESSAGES } from '../../messages/pin.js';

export default {
  name: 'pinhelp',
  aliases: ['pinh', 'pincommands'],
  description: 'Hiển thị danh sách lệnh của hệ thống ghim tự động',

  async execute(message) {
    try {
      const embed = createInfoEmbed({
        title: PIN_MESSAGES.HELP.MAIN_TITLE,
        description: PIN_MESSAGES.HELP.MAIN_DESCRIPTION,
        fields: [
          {
            name: PIN_MESSAGES.HELP.SECTIONS.SETUP.NAME,
            value: PIN_MESSAGES.HELP.SECTIONS.SETUP.VALUE,
            inline: false,
          },
          {
            name: PIN_MESSAGES.HELP.SECTIONS.MANAGEMENT.NAME,
            value: PIN_MESSAGES.HELP.SECTIONS.MANAGEMENT.VALUE,
            inline: false,
          },
          {
            name: PIN_MESSAGES.HELP.SECTIONS.USAGE.NAME,
            value: PIN_MESSAGES.HELP.SECTIONS.USAGE.VALUE,
            inline: false,
          },
        ],
      });

      await message.reply({ embeds: [embed] });
    } catch (error) {
      console.error('❌ Lỗi lệnh pinhelp:', error);
      const errorEmbed = createErrorEmbed(PIN_MESSAGES.ERRORS.LOAD_FAILED);
      await message.reply({ embeds: [errorEmbed] });
    }
  },
};


