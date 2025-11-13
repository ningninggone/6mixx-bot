import { WORDCHAIN_CONFIG } from '../../../config/wordchain.js';
import { createErrorEmbed, createInfoEmbed } from '../../../utils/createEmbed.js';
import { WORDCHAIN_MESSAGES } from '../utils/messages.js';
import { hasAdministratorPermission } from '../../../utils/checkPermissions.js';

export default {
  name: 'wchelp',
  aliases: ['wch', 'wccommands'],
  description: 'Hiển thị danh sách lệnh của trò chơi nối từ',

  async execute(message) {
    try {
      // Tạo fields array động
      const fields = [];

      // Chỉ thêm field quản lý nếu là admin
      if (hasAdministratorPermission(message.member)) {
        fields.push({
          name: WORDCHAIN_MESSAGES.HELP.SECTIONS.MANAGEMENT.NAME,
          value: WORDCHAIN_MESSAGES.HELP.SECTIONS.MANAGEMENT.VALUE,
          inline: false
        });
      }

      // Thêm các field còn lại
      fields.push(
        {
          name: WORDCHAIN_MESSAGES.HELP.SECTIONS.HELP_COMMANDS.NAME,
          value: WORDCHAIN_MESSAGES.HELP.SECTIONS.HELP_COMMANDS.VALUE(
            WORDCHAIN_CONFIG.MAX_SEARCH_PER_GAME
          ),
          inline: false
        },
        {
          name: WORDCHAIN_MESSAGES.HELP.SECTIONS.RULES.NAME,
          value: WORDCHAIN_MESSAGES.HELP.SECTIONS.RULES.VALUE,
          inline: false
        },
        {
          name: WORDCHAIN_MESSAGES.HELP.SECTIONS.AWARD.NAME,
          value: WORDCHAIN_MESSAGES.HELP.SECTIONS.AWARD.VALUE,
          inline: false
        }
      );

      const embed = createInfoEmbed({
        title: WORDCHAIN_MESSAGES.HELP.MAIN_TITLE,
        fields: fields
      });

      await message.reply({ embeds: [embed] });
    } catch (err) {
      console.error('[WHELP] Command error:', err);
      await message.reply({
        embeds: [
          createErrorEmbed({
            title: WORDCHAIN_MESSAGES.ERRORS.SYSTEM_ERROR.TITLE,
            description: WORDCHAIN_MESSAGES.ERRORS.SYSTEM_ERROR.DESCRIPTION
          })
        ]
      });
    }
  }
};
