/**
 * Transfer Command - Main command handler for coin transfers
 * Handles user input and orchestrates the transfer process
 */

import { createSuccessEmbed, createErrorEmbed } from '../../../../../utils/createEmbed.js';
import { COIN_CONFIG } from '../../../utils/config.js';
import { transferService } from '../TransferService.js';
import { transferHandler } from '../TransferHandler.js';
import { getTransferSuccessEmbed, getTransferErrorEmbed } from '../messages.js';
import { logger } from '../../../../../utils/logger.js';

export default {
  name: 'cointransfer',
  aliases: ['ck', 'chuyenkhoan', 'gui'],
  description: 'Chuyển coin cho người khác',

  async execute(message, args) {
    try {
      // Validate basic arguments
      if (args.length < 2) {
        const embed = createErrorEmbed({
          title: 'Thiếu thông tin',
          description: '**Cách dùng:** `.cointransfer` (aliases: `ck`, `chuyenkhoan`, `gui`) `@user <số_coin>`\n\n**Ví dụ:** `.cointransfer @user 100` hoặc `.gui @user 100`'
        });
        return message.reply({ embeds: [embed] });
      }

      // Parse target user
      const targetUser = message.mentions.users.first();
      if (!targetUser) {
        const embed = createErrorEmbed({
          title: 'Người nhận không hợp lệ',
          description: 'Vui lòng mention người dùng muốn chuyển coin.'
        });
        return message.reply({ embeds: [embed] });
      }


      // Validation: không tự chuyển cho mình
      if (targetUser.id === message.author.id) {
        const embed = createErrorEmbed(getTransferErrorEmbed('SELF_TRANSFER'));
        return message.reply({ embeds: [embed] });
      }

      // Parse amount
      const amountStr = args[1];
      const amount = parseInt(amountStr);
      if (isNaN(amount) || amount <= 0) {
        const embed = createErrorEmbed(getTransferErrorEmbed('INVALID_AMOUNT'));
        return message.reply({ embeds: [embed] });
      }

      if (amount < COIN_CONFIG.MIN_TRANSFER_AMOUNT) {
        const embed = createErrorEmbed(getTransferErrorEmbed('MINIMUM_AMOUNT', {
          minAmount: COIN_CONFIG.MIN_TRANSFER_AMOUNT
        }));
        return message.reply({ embeds: [embed] });
      }

      // Execute transfer using TransferService
      const result = await transferService.executeTransfer(
        message.author.id,
        targetUser.id,
        amount
      );

      if (!result.success) {
        let errorEmbed;

        switch (result.error) {
          case 'SELF_TRANSFER':
            errorEmbed = createErrorEmbed(getTransferErrorEmbed('SELF_TRANSFER'));
            break;

          case 'INVALID_AMOUNT':
            errorEmbed = createErrorEmbed(getTransferErrorEmbed('INVALID_AMOUNT'));
            break;

          case 'MINIMUM_AMOUNT':
            errorEmbed = createErrorEmbed(getTransferErrorEmbed('MINIMUM_AMOUNT', {
              minAmount: result.data?.minAmount || COIN_CONFIG.MIN_TRANSFER_AMOUNT
            }));
            break;

          case 'INVALID_VIP_LEVEL':
            errorEmbed = createErrorEmbed(getTransferErrorEmbed('UNKNOWN_ERROR'));
            break;

          case 'DAILY_LIMIT_EXCEEDED':
            errorEmbed = createErrorEmbed(getTransferErrorEmbed('DAILY_LIMIT_EXCEEDED', {
              limit: result.data?.dailyLimit || 0,
              remaining: result.data?.remainingLimit || 0
            }));
            break;

          case 'INSUFFICIENT_BALANCE':
            errorEmbed = createErrorEmbed(getTransferErrorEmbed('INSUFFICIENT_BALANCE', {
              required: result.data?.required || 0,
              current: result.data?.balance || 0
            }));
            break;

          case 'RECEIVER_NO_ACCOUNT':
            errorEmbed = createErrorEmbed(getTransferErrorEmbed('USER_NOT_FOUND'));
            break;

          default:
            errorEmbed = createErrorEmbed(getTransferErrorEmbed('UNKNOWN_ERROR'));
        }

        return message.reply({ embeds: [errorEmbed] });
      }

      // Success - create success embed using centralized messages
      const embedData = getTransferSuccessEmbed({
        sender: message.author.toString(),
        amount: amount,
        receiver: targetUser.toString(),
        fee: result.data.transferFee,
        feeRate: result.data.transferFeeRate,
        total: result.data.totalAmount
      });
      const embed = createSuccessEmbed(embedData);

      await message.reply({ embeds: [embed] });
    } catch (error) {
      logger.error('Lỗi lệnh cointransfer', error, {
        module: 'TransferCommand',
        function: 'execute',
        user: message.author?.id,
        args: args
      });

      const errorEmbed = createErrorEmbed(getTransferErrorEmbed('UNKNOWN_ERROR'));
      await message.reply({ embeds: [errorEmbed] });
    }
  }
};

// Export handler for interaction handling
export { transferHandler };
