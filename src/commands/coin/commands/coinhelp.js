import { hasAdministratorPermission } from '../../../utils/checkPermissions.js';
import { createInfoEmbed } from '../../../utils/createEmbed.js';
import { COIN_MESSAGES } from '../utils/messages.js';

export default {
  name: 'coinhelp',
  aliases: ['ch'],
  description: 'Hiển thị danh sách lệnh của hệ thống coin',

  async execute(message) {
    try {
      const embed = createInfoEmbed({
        title: COIN_MESSAGES.HELP.MAIN_TITLE,
        fields: [
          {
            name: COIN_MESSAGES.HELP.SECTIONS.HELP_COMMANDS.NAME,
            value: hasAdministratorPermission(message.member)
              ? COIN_MESSAGES.HELP.SECTIONS.HELP_COMMANDS.VALUE_ADMIN()
              : COIN_MESSAGES.HELP.SECTIONS.HELP_COMMANDS.VALUE_USER(),
            inline: false
          },
          {
            name: COIN_MESSAGES.HELP.SECTIONS.RULES.NAME,
            value: COIN_MESSAGES.HELP.SECTIONS.RULES.VALUE,
            inline: false
          },
          {
            name: COIN_MESSAGES.HELP.SECTIONS.AWARD.NAME,
            value: COIN_MESSAGES.HELP.SECTIONS.AWARD.VALUE,
            inline: false
          }
        ]
      });

      await message.reply({ embeds: [embed] });
    } catch (error) {
      console.error('❌ Lỗi lệnh coinhelp:', error);
      const errorEmbed = createInfoEmbed({
        title: COIN_MESSAGES.HELP.COMMAND_ERROR.TITLE,
        description: COIN_MESSAGES.HELP.COMMAND_ERROR.DESCRIPTION
      });
      await message.reply({ embeds: [errorEmbed] });
    }
  }
};
