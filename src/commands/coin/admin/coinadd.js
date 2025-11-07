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
        const embed = createErrorEmbed(COIN_MESSAGES.ADMIN_ADD.VALIDATION);
        return message.reply({ embeds: [embed] });
      }

      // Parse amount
      const amount = parseInt(amountStr);
      if (isNaN(amount) || amount <= 0) {
        const embed = createErrorEmbed({
          title: COIN_MESSAGES.ADMIN_ADD.INVALID_AMOUNT.TITLE,
          description: COIN_MESSAGES.ADMIN_ADD.INVALID_AMOUNT.DESCRIPTION
        });
        return message.reply({ embeds: [embed] });
      }

      // Thực hiện add coin
      const result = await addCoins(targetUser.id, amount);

      if (!result.success) {
        const embed = createErrorEmbed({
          title: COIN_MESSAGES.ERRORS.DATABASE_ERROR.TITLE,
          description: COIN_MESSAGES.ERRORS.DATABASE_ERROR.DESCRIPTION
        });
        return message.reply({ embeds: [embed] });
      }

      // Thành công
      const embed = createSuccessEmbed({
        title: COIN_MESSAGES.ADMIN_ADD.SUCCESS.TITLE,
        description: COIN_MESSAGES.ADMIN_ADD.SUCCESS.DESCRIPTION(
          targetUser.toString(),
          amount.toLocaleString(),
          result.newBalance.toLocaleString()
        )
      });

      await message.reply({ embeds: [embed] });
    } catch (error) {
      console.error('❌ Lỗi lệnh coinadd:', error);
      const errorEmbed = createErrorEmbed({
        title: COIN_MESSAGES.ERRORS.UNKNOWN_ERROR.TITLE,
        description: COIN_MESSAGES.ERRORS.UNKNOWN_ERROR.DESCRIPTION
      });
      await message.reply({ embeds: [errorEmbed] });
    }
  }
};
