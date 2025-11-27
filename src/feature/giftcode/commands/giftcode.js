import { giftcodeService } from '../GiftcodeService.js';
import { createGiftcodeUsageEmbed, createWarningEmbed, createErrorEmbed, GIFTCODE_MESSAGES } from '../messages.js';
import { GIFTCODE_CONFIG } from '../config.js';
import { logger } from '../../../shared/utils/logger.js';

export default {
  name: 'giftcode',
  aliases: ['gc'],
  description: 'Nhận coin từ giftcode',

  async execute(message, args) {
    try {
      // Validation 1: Check giftcode provided
      const code = args[0]?.toUpperCase();
      if (!code) {
        const embed = createWarningEmbed(GIFTCODE_MESSAGES.USAGE);
        return message.reply({ embeds: [embed] });
      }

      // Validate code format
      if (code.length > GIFTCODE_CONFIG.MAX_CODE_LENGTH || !GIFTCODE_CONFIG.CODE_REGEX.test(code)) {
        const embed = createWarningEmbed(GIFTCODE_MESSAGES.ERRORS.INVALID_CODE);
        return message.reply({ embeds: [embed] });
      }

      // Use giftcode
      const result = await giftcodeService.useGiftcode(code, message.author.id);

      if (!result.success) {
        let errorEmbed;
        switch (result.error) {
          case 'INVALID_CODE':
            errorEmbed = createWarningEmbed(GIFTCODE_MESSAGES.ERRORS.INVALID_CODE);
            break;

          case 'GIFTCODE_NOT_FOUND_OR_EXHAUSTED': {
            // Check if giftcode exists but is exhausted
            const infoResult = await giftcodeService.getGiftcodeInfo(code);
            if (infoResult.success && infoResult.data.isExhausted) {
              errorEmbed = createWarningEmbed(GIFTCODE_MESSAGES.ERRORS.EXHAUSTED);
            } else {
              errorEmbed = createWarningEmbed(GIFTCODE_MESSAGES.ERRORS.NOT_FOUND);
            }
            break;
          }

          case 'ALREADY_USED':
            errorEmbed = createWarningEmbed(GIFTCODE_MESSAGES.ERRORS.ALREADY_USED);
            break;

          case 'COIN_AWARD_FAILED':
          case 'DATABASE_ERROR':
          default:
            errorEmbed = createErrorEmbed(GIFTCODE_MESSAGES.ERRORS.UNKNOWN_ERROR);
            break;
        }
        return message.reply({ embeds: [errorEmbed] });
      }

      // Success - create success embed
      const embed = createGiftcodeUsageEmbed(result, message.author);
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
