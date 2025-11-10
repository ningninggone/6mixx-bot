import { hasAdministratorPermission } from '../../../utils/checkPermissions.js';
import { createErrorEmbed, createSuccessEmbed } from '../../../utils/createEmbed.js';
import { COIN_MESSAGES } from '../../../messages/coin.js';
import { removeCoins } from '../utils/coinService.js';

export default {
  name: 'coinremove',
  aliases: ['cremove', 'removecoin'],
  description: 'Trừ coin của user (Admin only)',

  async execute(message, args) {
    try {
      // Check permission
      if (!hasAdministratorPermission(message.member)) {
        const embed = createErrorEmbed(COIN_MESSAGES.ERRORS.PERMISSION_DENIED);
        return message.reply({ embeds: [embed] });
      }

      // Parse arguments
      const targetUser = message.mentions.users.first();
      const amountStr = args[1];

      // Validation
      if (!targetUser || !amountStr) {
        const embed = createErrorEmbed(COIN_MESSAGES.VALIDATION.ADMIN_REMOVE_SYNTAX);
        return message.reply({ embeds: [embed] });
      }

      // Parse amount
      const amount = parseInt(amountStr);
      if (isNaN(amount) || amount <= 0) {
        const embed = createErrorEmbed({
          title: COIN_MESSAGES.WARNINGS.INVALID_AMOUNT.title,
          description: COIN_MESSAGES.WARNINGS.INVALID_AMOUNT.description
        });
        return message.reply({ embeds: [embed] });
      }

      // Thực hiện remove coin
      const result = await removeCoins(targetUser.id, amount, message.author.id);

      if (!result.success) {
        if (result.reason === 'INSUFFICIENT_BALANCE') {
          const embed = createErrorEmbed({
            title: COIN_MESSAGES.WARNINGS.INSUFFICIENT_BALANCE_REMOVE.title,
            description: COIN_MESSAGES.WARNINGS.INSUFFICIENT_BALANCE_REMOVE.description(
              targetUser.toString(),
              result.currentBalance.toLocaleString(),
              amount.toLocaleString()
            )
          });
          return message.reply({ embeds: [embed] });
        } else {
          const embed = createErrorEmbed({
            title: COIN_MESSAGES.ERRORS.DATABASE_ERROR.title,
            description: COIN_MESSAGES.ERRORS.DATABASE_ERROR.description
          });
          return message.reply({ embeds: [embed] });
        }
      }

      // Thành công
      const embed = createSuccessEmbed({
        title: COIN_MESSAGES.SUCCESS.ADMIN_REMOVE.title,
        description: COIN_MESSAGES.SUCCESS.ADMIN_REMOVE.description(
          targetUser.toString(),
          amount.toLocaleString(),
          result.newBalance.toLocaleString()
        )
      });

      await message.reply({ embeds: [embed] });
    } catch (error) {
      console.error('❌ Lỗi lệnh coinremove:', error);
      const errorEmbed = createErrorEmbed({
        title: COIN_MESSAGES.ERRORS.UNKNOWN_ERROR.title,
        description: COIN_MESSAGES.ERRORS.UNKNOWN_ERROR.description
      });
      await message.reply({ embeds: [errorEmbed] });
    }
  }
};
