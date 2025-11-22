import {
  createSuccessEmbed,
  createErrorEmbed,
  createWarningEmbed
} from '../../../../utils/createEmbed.js';
import { giftcodeService } from '../../services/index.js';
import { logger } from '../../../../utils/logger.js';

export default {
  name: 'giftcode',
  aliases: ['gc'],
  description: 'Nhận coin từ giftcode',

  async execute(message, args) {
    try {
      // Validation 1: Check giftcode provided
      const code = args[0]?.toUpperCase();
      if (!code) {
        const embed = createWarningEmbed({
          title: 'Sử dụng giftcode',
          description:
            '**Cách dùng:** `.giftcode <mã_giftcode>`\n\n**Ví dụ:** `.giftcode WELCOME2024`'
        });
        return message.reply({ embeds: [embed] });
      }

      // Validate code format
      if (code.length > 20 || !/^[A-Z0-9_-]+$/i.test(code)) {
        const embed = createWarningEmbed({
          title: 'Mã giftcode không hợp lệ',
          description: 'Mã giftcode phải là chuỗi ký tự hợp lệ. Vui lòng kiểm tra lại.'
        });
        return message.reply({ embeds: [embed] });
      }

      // Use giftcode
      const result = await giftcodeService.useGiftcode(code, message.author.id);

      if (!result.success) {
        let errorEmbed;
        switch (result.error) {
          case 'INVALID_CODE':
            errorEmbed = createWarningEmbed({
              title: 'Mã giftcode không hợp lệ',
              description: 'Mã giftcode phải là chuỗi ký tự hợp lệ. Vui lòng kiểm tra lại.'
            });
            break;

          case 'GIFTCODE_NOT_FOUND_OR_EXHAUSTED': {
            // Check if giftcode exists but is exhausted
            const infoResult = await giftcodeService.getGiftcodeInfo(code);
            if (infoResult.success && infoResult.data.isExhausted) {
              errorEmbed = createWarningEmbed({
                title: 'Giftcode đã hết lượt sử dụng',
                description: 'Giftcode này đã được sử dụng hết số lượt cho phép.'
              });
            } else {
              errorEmbed = createWarningEmbed({
                title: 'Giftcode không tồn tại',
                description: 'Mã giftcode này không tồn tại hoặc đã bị vô hiệu hóa.'
              });
            }
            break;
          }

          case 'ALREADY_USED':
            errorEmbed = createWarningEmbed({
              title: 'Đã sử dụng giftcode này',
              description:
                'Bạn đã sử dụng giftcode này trước đó. Mỗi giftcode chỉ được sử dụng một lần.'
            });
            break;

          case 'COIN_AWARD_FAILED':
          case 'DATABASE_ERROR':
          default:
            errorEmbed = createErrorEmbed({
              title: 'Lỗi Không Xác Định',
              description: 'Bạn có thể thử lại hoặc liên hệ với Quản trị viên để được hỗ trợ.'
            });
            break;
        }
        return message.reply({ embeds: [errorEmbed] });
      }

      // Success - create success embed
      const fields = [
        {
          name: 'Lượt còn lại',
          value: result.data.isExhausted
            ? '🚫 **Hết lượt**'
            : `**${result.data.remainingUses}** lượt`,
          inline: true
        }
      ];

      if (result.data.isExhausted) {
        fields.push({
          name: 'Trạng thái',
          value: '🎉 **Giftcode đã được sử dụng hết!**',
          inline: false
        });
      }

      const embed = createSuccessEmbed({
        title: 'Nhận giftcode thành công!',
        description: `${message.author.toString()} đã nhận **${result.data.coinAmount.toLocaleString()}** coin từ giftcode **${result.data.code}**!\n\n💰 **Số dư hiện tại:** ${result.data.newBalance.toLocaleString()} coin`,
        fields
      });

      await message.reply({ embeds: [embed] });
    } catch (error) {
      logger.error('Lỗi lệnh giftcode', error, {
        module: 'GiftcodeCommand',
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
