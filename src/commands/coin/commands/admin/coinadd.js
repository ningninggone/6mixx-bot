import { createErrorEmbed, createSuccessEmbed } from '../../../../utils/createEmbed.js';
import { COIN_MESSAGES } from '../../utils/messages.js';
import { COIN_CONFIG } from '../../utils/config.js';
import { coinService, validationService } from '../../services/index.js';
import { logger } from '../../../../utils/logger.js';

export default {
  name: 'coinadd',
  aliases: ['themcoin'],
  description: 'Thêm coin cho user (Admin only)',

  async execute(message, args) {
    try {
      // Check permission - Silent fail
      const permCheck = validationService.validateAdminPermission(message.member);
      if (!permCheck.success) {
        return; // Silent fail
      }

      // Parse arguments
      // Nếu không tag ai thì tự áp dụng cho chính mình
      const targetUser = message.mentions.users.first() || message.author;
      const amountStr = targetUser === message.author ? args[0] : args[1];

      // Validation
      if (!amountStr) {
        const embed = createErrorEmbed({
          title: COIN_MESSAGES.VALIDATION.ADMIN_ADD_SYNTAX.title,
          description: COIN_MESSAGES.VALIDATION.ADMIN_ADD_SYNTAX.description
        });
        return message.reply({ embeds: [embed] });
      }

      // Parse amount
      const amount = parseInt(amountStr);
      const amountValidation = validationService.validateAmount(amount, 1);
      if (!amountValidation.success) {
        const embed = createErrorEmbed({
          title: COIN_MESSAGES.WARNINGS.INVALID_AMOUNT.title,
          description: COIN_MESSAGES.WARNINGS.INVALID_AMOUNT.description
        });
        return message.reply({ embeds: [embed] });
      }

      // Thực hiện add coin
      const result = await coinService.addCoinsAdmin(targetUser.id, amount, message.author.id);

      if (!result.success) {
        const embed = createErrorEmbed({
          title: COIN_MESSAGES.ERRORS.DATABASE_ERROR.title,
          description: COIN_MESSAGES.ERRORS.DATABASE_ERROR.description
        });
        return message.reply({ embeds: [embed] });
      }

      // Thành công - Format giống coinbalance
      const embed = createSuccessEmbed({
        title: COIN_MESSAGES.SUCCESS.ADMIN_ADD.title,
        fields: [
          {
            name: COIN_MESSAGES.INFO.COINBALANCE.USERNAME_FIELD,
            value: `${targetUser}`,
            inline: false
          },
          {
            name: 'Số coin đã thêm',
            value: `**+${amount.toLocaleString()}** ${COIN_CONFIG.EMOJI_MIXX_COIN}`,
            inline: false
          },
          {
            name: COIN_MESSAGES.INFO.COINBALANCE.BALANCE_FIELD,
            value: `**${result.newBalance.toLocaleString()}** ${COIN_CONFIG.EMOJI_MIXX_COIN}`,
            inline: false
          }
        ]
      });

      await message.reply({ embeds: [embed] });
    } catch (error) {
      logger.error('Lỗi lệnh coinadd', error, {
        module: 'CoinAddCommand',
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
