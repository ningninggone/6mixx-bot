// External dependencies
import { createErrorEmbed, createInfoEmbed } from '../../../utils/createEmbed.js';
import { logger } from '../../../utils/logger.js';

// Feature imports
import { COIN_MESSAGES } from '../utils/messages.js';
import {
  filterCommandsByPermission,
  getAdminCommands
} from '../../../utils/helpPermissionHelper.js';

export default {
  name: 'coinhelp',
  aliases: ['ch'],
  description: 'Hiển thị danh sách lệnh của hệ thống coin',

  async execute(message) {
    try {
      // Define all commands in coin module
      const allCommands = [
        'coinadd',
        'coinremove',
        'coinbalance',
        'coinleaderboard',
        'coinlog',
        'cointransfer',
        'shop',
        'buy',
        'balo',
        'giftcode',
        'giftcodelist',
        'giftcodeadd',
        'giftcodepause'
      ];

      // Get admin commands
      const adminCommands = getAdminCommands(allCommands);

      // Filter admin commands by permission
      const allowedAdminCommands = filterCommandsByPermission(
        message.member,
        adminCommands
      );

      // Build fields
      const fields = [];

      // Add ADMIN_COMMANDS field if user has permission for at least one admin command
      if (allowedAdminCommands.length > 0) {
        fields.push({
          name: COIN_MESSAGES.HELP.SECTIONS.ADMIN_COMMANDS.NAME,
          value: COIN_MESSAGES.HELP.SECTIONS.ADMIN_COMMANDS.VALUE(allowedAdminCommands),
          inline: false
        });
      }

      // Add USER_COMMANDS field (always visible)
      fields.push({
        name: COIN_MESSAGES.HELP.SECTIONS.USER_COMMANDS.NAME,
        value: COIN_MESSAGES.HELP.SECTIONS.USER_COMMANDS.VALUE(),
        inline: false
      });

      // Add HOW_TO_EARN sections
      fields.push(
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
      );

      const embed = createInfoEmbed({
        title: COIN_MESSAGES.HELP.MAIN_TITLE,
        fields
      });

      await message.reply({ embeds: [embed] });
    } catch (error) {
      logger.error('[COINHELP] Command error', error, {
        module: 'CoinHelpCommand',
        function: 'execute',
        user: message.author?.id
      });
      const errorEmbed = createErrorEmbed({
        title: COIN_MESSAGES.ERRORS.UNKNOWN_ERROR.title,
        description: COIN_MESSAGES.ERRORS.UNKNOWN_ERROR.description
      });
      await message.reply({ embeds: [errorEmbed] });
    }
  }
};
