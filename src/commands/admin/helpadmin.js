import { hasAdministratorPermission } from '../../utils/checkPermissions.js';
import { createErrorEmbed, createInfoEmbed } from '../../utils/createEmbed.js';
import { HELP_MESSAGES } from '../general/utils/help-messages.js';

export default {
  name: 'helpadmin',
  aliases: ['hadm', 'had'],
  description: 'Danh sách lệnh yêu cầu quyền hạn (Admin/Mod)',

  async execute(message) {
    if (!hasAdministratorPermission(message.member)) {
      const e = createErrorEmbed({
        title: 'KHÔNG THỂ THỰC HIỆN LỆNH',
        description: 'Bạn không có quyền xem danh sách lệnh admin.'
      });
      return message.reply({ embeds: [e] });
    }

    const embed = createInfoEmbed({
      title: HELP_MESSAGES.TITLES.ADMIN,
      description: 'Danh sách lệnh yêu cầu quyền hạn.',
      fields: [
        HELP_MESSAGES.SECTIONS.ADMIN_CORE,
        HELP_MESSAGES.SECTIONS.ADMIN_SETUP,
        HELP_MESSAGES.SECTIONS.GREET,
        HELP_MESSAGES.SECTIONS.LOG,
        HELP_MESSAGES.SECTIONS.ONLYMEDIA,
        HELP_MESSAGES.SECTIONS.TICKET,
        HELP_MESSAGES.SECTIONS.COIN_ADMIN
      ]
    });

    await message.reply({ embeds: [embed] });
  }
};
