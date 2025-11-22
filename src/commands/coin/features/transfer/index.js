/**
 * Transfer Command - Main command handler for coin transfers
 * Uses TransferService for business logic and TransferHandler for UI interactions
 */

import { createSuccessEmbed, createErrorEmbed } from '../../../../utils/createEmbed.js';
import { COIN_CONFIG } from '../../utils/config.js';
import { transferService } from './TransferService.js';
import { transferHandler } from './TransferHandler.js';
import { logger } from '../../../../utils/logger.js';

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
          title: 'Cú pháp sai',
          description:
            '**Cách dùng:** `.cointransfer` (aliases: `ck`, `chuyenkhoan`, `gui`) `@user <số_coin>`\n\n**Ví dụ:** `.cointransfer @user 100` hoặc `.gui @user 100`'
        });
        return message.reply({ embeds: [embed] });
      }

      // Validation: không tự chuyển cho mình
      if (targetUser.id === message.author.id) {
        const embed = createErrorEmbed({
          title: 'Không thể tự chuyển cho mình',
          description: 'Bạn không thể chuyển coin cho chính mình.'
        });
        return message.reply({ embeds: [embed] });
      }

      // Parse amount
      const amount = parseInt(amountStr);
      if (isNaN(amount) || amount <= 0) {
        const embed = createErrorEmbed({
          title: 'Số lượng không hợp lệ',
          description: 'Số coin phải là số dương.'
        });
        return message.reply({ embeds: [embed] });
      }

      if (amount < COIN_CONFIG.MIN_TRANSFER_AMOUNT) {
        const embed = createErrorEmbed({
          title: 'Số lượng quá ít',
          description: `Số coin chuyển tối thiểu là **${COIN_CONFIG.MIN_TRANSFER_AMOUNT}** ${COIN_CONFIG.EMOJI_MIXX_COIN}`
        });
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
            errorEmbed = createErrorEmbed({
              title: 'Không thể tự chuyển cho mình',
              description: 'Bạn không thể chuyển coin cho chính mình.'
            });
            break;

          case 'INVALID_AMOUNT':
            errorEmbed = createErrorEmbed({
              title: 'Số lượng không hợp lệ',
              description: 'Số coin phải là số dương.'
            });
            break;

          case 'MINIMUM_AMOUNT':
            errorEmbed = createErrorEmbed({
              title: 'Số lượng quá ít',
              description: `Số coin chuyển tối thiểu là **${result.data?.minAmount || COIN_CONFIG.MIN_TRANSFER_AMOUNT}** ${COIN_CONFIG.EMOJI_MIXX_COIN}`
            });
            break;

          case 'INVALID_VIP_LEVEL':
            errorEmbed = createErrorEmbed({
              title: 'Lỗi hệ thống',
              description: 'Không tìm thấy thông tin VIP!'
            });
            break;

          case 'DAILY_LIMIT_EXCEEDED':
            errorEmbed = createErrorEmbed({
              title: 'Vượt hạn mức chuyển tiền',
              description: `Bạn chỉ có thể chuyển tối đa **${result.data?.dailyLimit?.toLocaleString() || 0}** ${COIN_CONFIG.EMOJI_MIXX_COIN} mỗi ngày.\n\nCòn lại: **${result.data?.remainingLimit?.toLocaleString() || 0}** ${COIN_CONFIG.EMOJI_MIXX_COIN}`
            });
            break;

          case 'INSUFFICIENT_BALANCE':
            errorEmbed = createErrorEmbed({
              title: 'Không đủ coin',
              description: `Bạn cần **${result.data?.required?.toLocaleString() || 0}** ${COIN_CONFIG.EMOJI_MIXX_COIN} (bao gồm phí chuyển **${result.data?.transferFee?.toLocaleString() || 0}** ${COIN_CONFIG.EMOJI_MIXX_COIN}).\n\nSố dư hiện tại: **${result.data?.balance?.toLocaleString() || 0}** ${COIN_CONFIG.EMOJI_MIXX_COIN}`
            });
            break;

          case 'RECEIVER_NO_ACCOUNT':
            errorEmbed = createErrorEmbed({
              title: 'Người nhận không tồn tại',
              description: 'Người dùng này chưa có tài khoản coin.'
            });
            break;

          default:
            errorEmbed = createErrorEmbed({
              title: 'Lỗi Không Xác Định',
              description: 'Bạn có thể thử lại hoặc liên hệ với Quản trị viên để được hỗ trợ.'
            });
        }

        return message.reply({ embeds: [errorEmbed] });
      }

      // Success - create success embed
      const embed = createSuccessEmbed({
        title: 'Chuyển coin thành công',
        description: `${message.author.toString()} đã chuyển **${amount.toLocaleString()}** ${COIN_CONFIG.EMOJI_MIXX_COIN} cho ${targetUser.toString()}`,
        fields:
          result.data.transferFee > 0
            ? [
                {
                  name: 'Phí chuyển tiền',
                  value: `**${result.data.transferFee.toLocaleString()}** ${COIN_CONFIG.EMOJI_MIXX_COIN} (${(result.data.transferFeeRate * 100).toFixed(1)}%)`,
                  inline: true
                },
                {
                  name: 'Tổng đã trừ',
                  value: `**${result.data.totalAmount.toLocaleString()}** ${COIN_CONFIG.EMOJI_MIXX_COIN}`,
                  inline: true
                }
              ]
            : []
      });

      await message.reply({ embeds: [embed] });
    } catch (error) {
      logger.error('Lỗi lệnh cointransfer', error, {
        module: 'TransferCommand',
        function: 'execute',
        user: message.author?.id
      });

      const errorEmbed = createErrorEmbed({
        title: 'Lỗi Không Xác Định',
        description: 'Bạn có thể thử lại hoặc liên hệ với Quản trị viên để được hỗ trợ.'
      });

      await message.reply({ embeds: [errorEmbed] });
    }
  }
};

// Export handler for interaction handling
export { transferHandler };
