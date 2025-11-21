import { createSuccessEmbed, createErrorEmbed } from '../../../utils/createEmbed.js';
import { COIN_MESSAGES } from '../utils/messages.js';
import { COIN_CONFIG } from '../utils/config.js';
import { coinService, validationService } from '../services/index.js';
import { userRepository } from '../repositories/index.js';
import { getVipLevelByUserLevel } from '../utils/vip.js';
import { User } from '../../../database/models/User.js';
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

      // Lấy thông tin user và VIP
      const senderUser = await User.findOne({ userId: message.author.id })
        .select('vipLevel dailyTransferAmount lastTransferDate')
        .lean();
      const vipLevel = senderUser?.vipLevel || 0;
      const vipData = getVipLevelByUserLevel(vipLevel);

      if (!vipData) {
        const embed = createErrorEmbed({
          title: '❌ Lỗi hệ thống',
          description: 'Không tìm thấy thông tin VIP!'
        });
        return message.reply({ embeds: [embed] });
      }

      // Reset daily transfer amount nếu là ngày mới (Vietnam timezone)
      const now = new Date();
      const vietnamTime = new Date(now.getTime() + 7 * 60 * 60 * 1000);
      const today = vietnamTime.toISOString().split('T')[0];
      let currentDailyTransfer = senderUser?.dailyTransferAmount || 0;

      if (senderUser?.lastTransferDate !== today) {
        currentDailyTransfer = 0;
        // Update lastTransferDate
        await User.findOneAndUpdate(
          { userId: message.author.id },
          { lastTransferDate: today, dailyTransferAmount: 0 }
        );
      }

      // Kiểm tra hạn mức chuyển tiền hàng ngày
      if (currentDailyTransfer + amount > vipData.dailyTransferLimit) {
        const remainingLimit = vipData.dailyTransferLimit - currentDailyTransfer;
        const embed = createErrorEmbed({
          title: '❌ Vượt hạn mức chuyển tiền',
          description: `Bạn chỉ có thể chuyển tối đa **${vipData.dailyTransferLimit.toLocaleString()}** ${COIN_CONFIG.EMOJI_MIXX_COIN} mỗi ngày với VIP ${vipLevel}.\n\nĐã chuyển hôm nay: **${currentDailyTransfer.toLocaleString()}** ${COIN_CONFIG.EMOJI_MIXX_COIN}\nCòn lại: **${remainingLimit.toLocaleString()}** ${COIN_CONFIG.EMOJI_MIXX_COIN}`
        });
        return message.reply({ embeds: [embed] });
      }

      // Tính phí chuyển tiền
      const transferFee = Math.round(amount * vipData.transferFee);
      const totalAmount = amount + transferFee;

      // Kiểm tra balance của sender (bao gồm phí)
      const senderBalance = await coinService.getUserBalance(message.author.id);
      const balanceValidation = validationService.validateBalance(senderBalance, totalAmount);
      if (!balanceValidation.success) {
        const embed = createErrorEmbed({
          title: COIN_MESSAGES.WARNINGS.INSUFFICIENT_BALANCE.title,
          description: `Bạn cần **${totalAmount.toLocaleString()}** ${COIN_CONFIG.EMOJI_MIXX_COIN} (bao gồm phí chuyển **${transferFee.toLocaleString()}** ${COIN_CONFIG.EMOJI_MIXX_COIN}).\n\nSố dư hiện tại: **${senderBalance.toLocaleString()}** ${COIN_CONFIG.EMOJI_MIXX_COIN}`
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

      // Thực hiện transfer amount
      const transferResult = await coinService.transferCoins(
        message.author.id,
        targetUser.id,
        amount
      );

      if (!transferResult.success) {
        const embed = createErrorEmbed({
          title: COIN_MESSAGES.ERRORS.DATABASE_ERROR.title,
          description: COIN_MESSAGES.ERRORS.DATABASE_ERROR.description
        });
        return message.reply({ embeds: [embed] });
      }

      // Nếu có phí, burn fee (transfer to system)
      let feeResult = { success: true };
      if (transferFee > 0) {
        feeResult = await userRepository.removeCoins(message.author.id, transferFee);
        if (!feeResult.success) {
          logger.warn('Failed to deduct transfer fee', null, {
            module: 'CoinTransferCommand',
            function: 'execute',
            userId: message.author.id,
            fee: transferFee
          });
          // Continue anyway, fee deduction failure shouldn't block transfer
        }
      }

      // Cập nhật daily transfer amount
      await User.findOneAndUpdate(
        { userId: message.author.id },
        {
          $inc: { dailyTransferAmount: amount },
          $set: { lastTransferDate: today }
        }
      );

      // Tạo embed thành công
      const embed = createSuccessEmbed({
        title: COIN_MESSAGES.SUCCESS.TRANSFER.title,
        description: COIN_MESSAGES.SUCCESS.TRANSFER.description(
          message.author.toString(),
          targetUser.toString(),
          amount.toLocaleString()
        ),
        fields:
          transferFee > 0
            ? [
                {
                  name: '💰 Phí chuyển tiền',
                  value: `**${transferFee.toLocaleString()}** ${COIN_CONFIG.EMOJI_MIXX_COIN} (${(vipData.transferFee * 100).toFixed(1)}%)`,
                  inline: true
                },
                {
                  name: '📊 Tổng đã trừ',
                  value: `**${totalAmount.toLocaleString()}** ${COIN_CONFIG.EMOJI_MIXX_COIN}`,
                  inline: true
                }
              ]
            : []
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
