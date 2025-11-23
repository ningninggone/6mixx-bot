/**
 * Transfer Command - Main command handler for coin transfers
 * Handles user input and orchestrates the transfer process
 */

import { createSuccessEmbed, createErrorEmbed } from '../../../../../utils/createEmbed.js';
import { COIN_CONFIG } from '../../../utils/config.js';
import { transferService } from '../TransferService.js';
import { getTransferErrorEmbed, getTransferConfirmEmbed } from '../messages.js';
import { logger } from '../../../../../utils/logger.js';
import { ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js';
import { transferHandler } from '../TransferHandler.js';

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
          description:
            '**Cách dùng:** `.cointransfer` (aliases: `ck`, `chuyenkhoan`, `gui`) `@user <số_coin>`\n\n**Ví dụ:** `.cointransfer @user 100` hoặc `.gui @user 100`'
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
        const embed = createErrorEmbed(
          getTransferErrorEmbed('MINIMUM_AMOUNT', {
            minAmount: COIN_CONFIG.MIN_TRANSFER_AMOUNT
          })
        );
        return message.reply({ embeds: [embed] });
      }

      // Get transfer fee info for confirmation
      const feeInfo = await transferService.getTransferFeeInfo(message.author.id, amount);
      if (!feeInfo.success) {
        const embed = createErrorEmbed(getTransferErrorEmbed('UNKNOWN_ERROR'));
        return message.reply({ embeds: [embed] });
      }

      // Get current balance
      const balanceResult = await transferService.getUserBalance(message.author.id);
      if (!balanceResult.success) {
        const embed = createErrorEmbed(getTransferErrorEmbed('UNKNOWN_ERROR'));
        return message.reply({ embeds: [embed] });
      }

      const currentBalance = balanceResult.balance;
      const transferFee = feeInfo.fee;
      const totalDeducted = feeInfo.total;
      const newBalance = currentBalance - totalDeducted;

      // Create confirmation embed
      const confirmEmbed = createSuccessEmbed(
        getTransferConfirmEmbed({
          sender: message.author.toString(),
          receiver: targetUser.toString(),
          amount: amount,
          fee: transferFee,
          feeRate: feeInfo.feePercentage,
          total: totalDeducted,
          currentBalance: currentBalance,
          newBalance: newBalance
        })
      );

      // Create confirmation buttons
      const confirmButton = new ButtonBuilder()
        .setCustomId(`transfer_confirm_${message.author.id}_${targetUser.id}_${amount}`)
        .setLabel('Xác nhận')
        .setStyle(ButtonStyle.Success);

      const cancelButton = new ButtonBuilder()
        .setCustomId(`transfer_cancel_${message.author.id}`)
        .setLabel('Hủy')
        .setStyle(ButtonStyle.Danger);

      const row = new ActionRowBuilder().addComponents(confirmButton, cancelButton);

      const replyMessage = await message.reply({ embeds: [confirmEmbed], components: [row] });

      // Auto cancel after 30 seconds
      const timeoutId = setTimeout(async () => {
        try {
          // Check if timeout was already cleared (user clicked button)
          if (!transferHandler.constructor.transferTimeouts.has(replyMessage.id)) {
            return; // Already handled
          }

          const cancelEmbed = createErrorEmbed({
            title: 'Giao dịch đã bị hủy',
            description:
              'Giao dịch của bạn đã tự động hủy do không xác nhận trong thời gian quy định.'
          });

          await replyMessage.edit({
            embeds: [cancelEmbed],
            components: [] // Remove buttons
          });

          logger.info('Transfer auto-cancelled due to timeout', {
            userId: message.author.id,
            targetUserId: targetUser.id,
            amount: amount,
            messageId: replyMessage.id
          });

          // Clean up
          transferHandler.constructor.transferTimeouts.delete(replyMessage.id);
        } catch (error) {
          logger.error('Failed to auto-cancel transfer', error, {
            userId: message.author.id,
            messageId: replyMessage.id
          });
          // Clean up on error too
          transferHandler.constructor.transferTimeouts.delete(replyMessage.id);
        }
      }, 30000); // 30 seconds

      // Store timeout ID for cleanup when user clicks button
      transferHandler.constructor.transferTimeouts.set(replyMessage.id, timeoutId);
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
