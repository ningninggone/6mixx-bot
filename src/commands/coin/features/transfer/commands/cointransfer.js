/**
 * Transfer Command - Main command handler for coin transfers
 * Handles user input and orchestrates the transfer process
 */

import { createSuccessEmbed, createErrorEmbed } from '../../../../../utils/createEmbed.js';
import { COIN_CONFIG } from '../../../utils/config.js';
import { transferService } from '../TransferService.js';
import { transferHandler } from '../TransferHandler.js';
import { getTransferErrorEmbed } from '../messages.js';
import { logger } from '../../../../../utils/logger.js';
import { ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js';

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
      const confirmEmbed = createSuccessEmbed({
        title: 'Xác nhận chuyển khoản',
        description: `Bạn có đồng ý chuyển cho ${targetUser.toString()} **${amount.toLocaleString()}** ${COIN_CONFIG.EMOJI_MIXX_COIN} với mức phí **${transferFee.toLocaleString()}** ${COIN_CONFIG.EMOJI_MIXX_COIN} (**${feeInfo.feePercentage.toFixed(1)}%**) không?`,
        fields: [
          {
            name: 'Số dư hiện tại',
            value: `**${currentBalance.toLocaleString()}** ${COIN_CONFIG.EMOJI_MIXX_COIN}`,
            inline: true
          },
          {
            name: 'Số dư sau chuyển',
            value: `**${newBalance.toLocaleString()}** ${COIN_CONFIG.EMOJI_MIXX_COIN}`,
            inline: true
          }
        ]
      });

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

      await message.reply({ embeds: [confirmEmbed], components: [row] });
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
