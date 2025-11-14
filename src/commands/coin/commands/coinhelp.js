import { createInfoEmbed } from '../../../utils/createEmbed.js';
import { COIN_MESSAGES } from '../../../messages/coin.js';

export default {
  name: 'coinhelp',
  aliases: ['chelp', 'coincommands'],
  description: 'Hiển thị danh sách lệnh của hệ thống coin',

  async execute(message) {
    try {
      const embed = createInfoEmbed({
        title: COIN_MESSAGES.HELP.MAIN_TITLE,
        description: COIN_MESSAGES.HELP.MAIN_DESCRIPTION,
        fields: [
          {
            name: COIN_MESSAGES.HELP.SECTIONS.MECHANISM.NAME,
            value: COIN_MESSAGES.HELP.SECTIONS.MECHANISM.VALUE,
            inline: false
          },
          {
            name: COIN_MESSAGES.HELP.SECTIONS.PURPOSE.NAME,
            value: COIN_MESSAGES.HELP.SECTIONS.PURPOSE.VALUE,
            inline: false
          },
          {
            name: COIN_MESSAGES.HELP.SECTIONS.COMMANDS.NAME,
            value: COIN_MESSAGES.HELP.SECTIONS.COMMANDS.VALUE,
            inline: false
          },
          {
            name: COIN_MESSAGES.HELP.SECTIONS.ADMIN.NAME,
            value: COIN_MESSAGES.HELP.SECTIONS.ADMIN.VALUE,
            inline: false
          }
        ]
      });

      await message.reply({ embeds: [embed] });
    } catch (error) {
      console.error('❌ Lỗi lệnh coinhelp:', error);
      const errorEmbed = createInfoEmbed({
        title: 'LỖI',
        description: 'Không thể tải danh sách lệnh. Vui lòng thử lại sau.'
      });
      await message.reply({ embeds: [errorEmbed] });
    }
  }
};

