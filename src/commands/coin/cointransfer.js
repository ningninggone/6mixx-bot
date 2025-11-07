import { createSuccessEmbed, createErrorEmbed } from '../../utils/createEmbed.js';
import { COIN_MESSAGES } from '../../messages/coin.js';
import { COIN_CONFIG } from '../../config/coin.js';
import { transferCoins, getUserBalance } from './utils/coinService.js';

export default {
  name: 'cointransfer',
  aliases: ['ct', 'transfer', 'sendcoin'],
  description: 'Chuyển coin cho người khác (có phí 5%)',

  async execute(message, args) {
    try {
      // Parse arguments
      const targetUser = message.mentions.users.first();
      const amountStr = args[1];

      // Validation: phải mention user và có số lượng
      if (!targetUser || !amountStr) {
        const embed = createErrorEmbed(COIN_MESSAGES.TRANSFER.VALIDATION);
        return message.reply({ embeds: [embed] });
      }

      // Validation: không tự chuyển cho mình
      if (targetUser.id === message.author.id) {
        const embed = createErrorEmbed({
          title: COIN_MESSAGES.TRANSFER.SAME_USER.TITLE,
          description: COIN_MESSAGES.TRANSFER.SAME_USER.DESCRIPTION
        });
        return message.reply({ embeds: [embed] });
      }

      // Parse và validate số lượng
      const amount = parseInt(amountStr);
      if (isNaN(amount) || amount <= 0) {
        const embed = createErrorEmbed({
          title: COIN_MESSAGES.TRANSFER.INVALID_AMOUNT.TITLE,
          description: COIN_MESSAGES.TRANSFER.INVALID_AMOUNT.DESCRIPTION
        });
        return message.reply({ embeds: [embed] });
      }

      // Validate số lượng tối thiểu
      if (amount < COIN_CONFIG.MIN_TRANSFER_AMOUNT) {
        const embed = createErrorEmbed({
          title: COIN_MESSAGES.TRANSFER.MINIMUM_AMOUNT.TITLE,
          description: COIN_MESSAGES.TRANSFER.MINIMUM_AMOUNT.DESCRIPTION(COIN_CONFIG.MIN_TRANSFER_AMOUNT)
        });
        return message.reply({ embeds: [embed] });
      }

      // Kiểm tra balance của sender
      const senderBalance = await getUserBalance(message.author.id);
      const requiredAmount = amount; // Bao gồm phí

      if (senderBalance < requiredAmount) {
        const embed = createErrorEmbed({
          title: COIN_MESSAGES.TRANSFER.INSUFFICIENT_BALANCE.TITLE,
          description: COIN_MESSAGES.TRANSFER.INSUFFICIENT_BALANCE.DESCRIPTION(
            senderBalance.toLocaleString(),
            requiredAmount.toLocaleString()
          )
        });
        return message.reply({ embeds: [embed] });
      }

      // Kiểm tra receiver có tài khoản không
      const receiverBalance = await getUserBalance(targetUser.id);
      if (receiverBalance === 0) {
        // User chưa có tài khoản coin
        const embed = createErrorEmbed({
          title: COIN_MESSAGES.TRANSFER.USER_NOT_FOUND.TITLE,
          description: COIN_MESSAGES.TRANSFER.USER_NOT_FOUND.DESCRIPTION
        });
        return message.reply({ embeds: [embed] });
      }

      // Thực hiện transfer
      const result = await transferCoins(message.author.id, targetUser.id, amount);

      if (!result.success) {
        const embed = createErrorEmbed({
          title: COIN_MESSAGES.ERRORS.DATABASE_ERROR.TITLE,
          description: COIN_MESSAGES.ERRORS.DATABASE_ERROR.DESCRIPTION
        });
        return message.reply({ embeds: [embed] });
      }

      // Tạo embed thành công
      const embed = createSuccessEmbed({
        title: COIN_MESSAGES.TRANSFER.SUCCESS.TITLE,
        description: COIN_MESSAGES.TRANSFER.SUCCESS.DESCRIPTION(
          message.author.toString(),
          targetUser.toString(),
          amount.toLocaleString(),
          result.fee.toLocaleString(),
          result.received.toLocaleString()
        )
      });

      await message.reply({ embeds: [embed] });
    } catch (error) {
      console.error('❌ Lỗi lệnh cointransfer:', error);
      const errorEmbed = createErrorEmbed({
        title: COIN_MESSAGES.ERRORS.DATABASE_ERROR.TITLE,
        description: COIN_MESSAGES.ERRORS.DATABASE_ERROR.DESCRIPTION
      });
      await message.reply({ embeds: [errorEmbed] });
    }
  }
};
