import { hasAdministratorPermission } from '../../../utils/checkPermissions.js';
import { createErrorEmbed, createSuccessEmbed } from '../../../utils/createEmbed.js';
import { COIN_MESSAGES } from '../../../messages/coin.js';
import { addCoins } from '../utils/coinService.js';

export default {
  name: 'coinadd',
  aliases: ['cadd', 'addcoin'],
  description: 'Thêm coin cho user (Admin only)',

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
        const embed = createErrorEmbed(COIN_MESSAGES.VALIDATION.ADMIN_ADD_SYNTAX);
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

      // Thực hiện add coin
      const result = await addCoins(targetUser.id, amount, message.author.id);

      if (!result.success) {
        const embed = createErrorEmbed({
          title: COIN_MESSAGES.ERRORS.DATABASE_ERROR.title,
          description: COIN_MESSAGES.ERRORS.DATABASE_ERROR.description
        });
        return message.reply({ embeds: [embed] });
      }

      // Thành công
      const embed = createSuccessEmbed({
        title: COIN_MESSAGES.SUCCESS.ADMIN_ADD.title,
        description: COIN_MESSAGES.SUCCESS.ADMIN_ADD.description(
          targetUser.toString(),
          amount.toLocaleString(),
          result.newBalance.toLocaleString()
        )
      });

      await message.reply({ embeds: [embed] });
    } catch (error) {
      console.error('❌ Lỗi lệnh coinadd:', error);
      const errorEmbed = createErrorEmbed({
        title: COIN_MESSAGES.ERRORS.UNKNOWN_ERROR.title,
        description: COIN_MESSAGES.ERRORS.UNKNOWN_ERROR.description
      });
      await message.reply({ embeds: [errorEmbed] });
    }
  }
};
