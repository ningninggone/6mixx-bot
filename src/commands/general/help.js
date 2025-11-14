import { createInfoEmbed } from '../../utils/createEmbed.js';
import { HELP_MESSAGES } from './utils/help-messages.js';

export default {
  name: 'help',
  aliases: [],
  description: 'Hiển thị danh sách lệnh public hoặc help admin',

  async execute(message, args) {
    const isAdminRequest = args?.[0]?.toLowerCase() === 'admin';

    if (isAdminRequest) {
      // Gợi ý dùng help admin chuyên dụng
      const embed = createInfoEmbed({
        title: HELP_MESSAGES.TITLES.ADMIN,
        description: 'Dùng lệnh `helpadmin` để xem danh sách lệnh yêu cầu quyền hạn.'
      });
      return message.reply({ embeds: [embed] });
    }

    const embed = createInfoEmbed({
      title: HELP_MESSAGES.TITLES.PUBLIC,
      description: 'Danh sách các lệnh mọi người có thể sử dụng.',
      fields: [
        HELP_MESSAGES.SECTIONS.GENERAL,
        HELP_MESSAGES.SECTIONS.WORDCHAIN,
        HELP_MESSAGES.SECTIONS.COIN
      ]
    });

    await message.reply({ embeds: [embed] });
  }
};
