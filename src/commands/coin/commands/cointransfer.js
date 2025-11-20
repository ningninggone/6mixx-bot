import { createSuccessEmbed, createErrorEmbed } from '../../../utils/createEmbed.js';
import { COIN_MESSAGES } from '../utils/messages.js';
import { COIN_CONFIG } from '../utils/config.js';
import { coinService, validationService } from '../services/index.js';
import { logger } from '../../../utils/logger.js';

export default {
  name: 'cointransfer',
  aliases: ['ck', 'chuyenkhoan', 'gui'],
  description: 'Chuyển coin cho người khác',

  async execute(message, args) {
    try {
      // Parse arguments
      const targetUser = message.mentions.users.first();
      const amountStr = args[1];

      // Validation: phải mention user và có số lượng
      if (!targetUser || !amountStr) {
        const embed = createErrorEmbed({
          title: COIN_MESSAGES.VALIDATION.TRANSFER_SYNTAX.title,
          description: COIN_MESSAGES.VALIDATION.TRANSFER_SYNTAX.description
        });
        return message.reply({ embeds: [embed] });
      }

      // Validation: không tự chuyển cho mình
      if (targetUser.id === message.author.id) {
        const embed = createErrorEmbed({
          title: COIN_MESSAGES.WARNINGS.SAME_USER.title,
          description: COIN_MESSAGES.WARNINGS.SAME_USER.description
        });
        return message.reply({ embeds: [embed] });
      }

      // Parse và validate số lượng
      const amount = parseInt(amountStr);
      const amountValidation = validationService.validateTransferAmount(amount);
      if (!amountValidation.success) {
        let embed;
        if (amountValidation.error === 'INVALID_AMOUNT') {
          embed = createErrorEmbed({
            title: COIN_MESSAGES.WARNINGS.INVALID_AMOUNT.title,
            description: COIN_MESSAGES.WARNINGS.INVALID_AMOUNT.description
          });
        } else if (amountValidation.error === 'MINIMUM_AMOUNT') {
          embed = createErrorEmbed({
            title: COIN_MESSAGES.WARNINGS.MINIMUM_AMOUNT.title,
            description: COIN_MESSAGES.WARNINGS.MINIMUM_AMOUNT.description(
              COIN_CONFIG.MIN_TRANSFER_AMOUNT
            )
          });
        }
        return message.reply({ embeds: [embed] });
      }

      // Kiểm tra balance của sender
      const senderBalance = await coinService.getUserBalance(message.author.id);
      const balanceValidation = validationService.validateBalance(senderBalance, amount);
      if (!balanceValidation.success) {
        const embed = createErrorEmbed({
          title: COIN_MESSAGES.WARNINGS.INSUFFICIENT_BALANCE.title,
          description: COIN_MESSAGES.WARNINGS.INSUFFICIENT_BALANCE.description(
            senderBalance.toLocaleString(),
            amount.toLocaleString()
          )
        });
        return message.reply({ embeds: [embed] });
      }

      // Kiểm tra receiver có tài khoản không
      const receiverBalance = await coinService.getUserBalance(targetUser.id);
      if (receiverBalance === 0) {
        const embed = createErrorEmbed({
          title: COIN_MESSAGES.WARNINGS.USER_NOT_FOUND.title,
          description: COIN_MESSAGES.WARNINGS.USER_NOT_FOUND.description
        });
        return message.reply({ embeds: [embed] });
      }

      // Thực hiện transfer
      const result = await coinService.transferCoins(message.author.id, targetUser.id, amount);

      if (!result.success) {
        const embed = createErrorEmbed({
          title: COIN_MESSAGES.ERRORS.DATABASE_ERROR.title,
          description: COIN_MESSAGES.ERRORS.DATABASE_ERROR.description
        });
        return message.reply({ embeds: [embed] });
      }

      // Tạo embed thành công
      const embed = createSuccessEmbed({
        title: COIN_MESSAGES.SUCCESS.TRANSFER.title,
        description: COIN_MESSAGES.SUCCESS.TRANSFER.description(
          message.author.toString(),
          targetUser.toString(),
          amount.toLocaleString()
        )
      });

      await message.reply({ embeds: [embed] });
    } catch (error) {
      logger.error('Lỗi lệnh cointransfer', error, {
        module: 'CoinTransferCommand',
        function: 'execute',
        user: message.author?.id
      });
      const errorEmbed = createErrorEmbed({
        title: COIN_MESSAGES.ERRORS.DATABASE_ERROR.title,
        description: COIN_MESSAGES.ERRORS.DATABASE_ERROR.description
      });
      await message.reply({ embeds: [errorEmbed] });
    }
  }
};
