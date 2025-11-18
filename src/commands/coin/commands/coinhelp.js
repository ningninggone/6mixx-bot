import { hasAdministratorPermission } from '../../../utils/checkPermissions.js';
import { createInfoEmbed } from '../../../utils/createEmbed.js';
import { COIN_MESSAGES } from '../utils/messages.js';
import { logger } from '../../../utils/logger.js';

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
            name: COIN_MESSAGES.HELP.SECTIONS.HOW_TO_EARN.CHAT.NAME,
            value: COIN_MESSAGES.HELP.SECTIONS.HOW_TO_EARN.CHAT.VALUE(),
            inline: false
          },
          {
            name: COIN_MESSAGES.HELP.SECTIONS.HOW_TO_EARN.WORDCHAIN.NAME,
            value: COIN_MESSAGES.HELP.SECTIONS.HOW_TO_EARN.WORDCHAIN.VALUE(),
            inline: false
          },
          {
            name: COIN_MESSAGES.HELP.SECTIONS.HOW_TO_EARN.CONFESSION.NAME,
            value: COIN_MESSAGES.HELP.SECTIONS.HOW_TO_EARN.CONFESSION.VALUE(),
            inline: false
          },
          {
            name: COIN_MESSAGES.HELP.SECTIONS.HOW_TO_EARN.GIFTCODE.NAME,
            value: COIN_MESSAGES.HELP.SECTIONS.HOW_TO_EARN.GIFTCODE.VALUE,
            inline: false
          },
          {
            name: COIN_MESSAGES.HELP.SECTIONS.HOW_TO_EARN.TRANSFER.NAME,
            value: COIN_MESSAGES.HELP.SECTIONS.HOW_TO_EARN.TRANSFER.VALUE,
            inline: false
          }
        ]
      });

      await message.reply({ embeds: [embed] });
    } catch (error) {
      logger.error('Lỗi lệnh coinhelp', error, {
        module: 'CoinHelpCommand',
        function: 'execute',
        user: message.author?.id
      });
      const errorEmbed = createInfoEmbed({
        title: COIN_MESSAGES.ERRORS.UNKNOWN_ERROR.title,
        description: COIN_MESSAGES.ERRORS.UNKNOWN_ERROR.description
      });
      await message.reply({ embeds: [errorEmbed] });
    }
  }
};
