import { giftcodeService } from '../GiftcodeService.js';
import { createGiftcodeUsageEmbed, getGiftcodeErrorEmbed, getGiftcodeEmbed, GIFTCODE_MESSAGES } from '../messages.js';
import { GIFTCODE_CONFIG } from '../config.js';
import { createEmbed } from '../../../shared/utils/embed.js';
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
        const embed = createEmbed(getGiftcodeEmbed('USAGE'));
        return message.reply({ embeds: [embed] });
      }

      // Validate code format
      if (code.length > GIFTCODE_CONFIG.MAX_CODE_LENGTH || !GIFTCODE_CONFIG.CODE_REGEX.test(code)) {
        const embed = createEmbed(getGiftcodeErrorEmbed('INVALID_CODE'));
        return message.reply({ embeds: [embed] });
      }

      // Use giftcode
      const result = await giftcodeService.useGiftcode(code, message.author.id);

      if (!result.success) {
        let errorData;
        switch (result.error) {
          case 'INVALID_CODE':
            errorData = getGiftcodeErrorEmbed('INVALID_CODE');
            break;

          case 'GIFTCODE_NOT_FOUND_OR_EXHAUSTED': {
            // Check if giftcode exists but is exhausted
            const infoResult = await giftcodeService.getGiftcodeInfo(code);
            if (infoResult.success && infoResult.data.isExhausted) {
              errorData = getGiftcodeErrorEmbed('EXHAUSTED');
            } else {
              errorData = getGiftcodeErrorEmbed('NOT_FOUND');
            }
            break;
          }

          case 'ALREADY_USED':
            errorData = getGiftcodeErrorEmbed('ALREADY_USED');
            break;

          case 'COIN_AWARD_FAILED':
          case 'DATABASE_ERROR':
          default:
            errorData = getGiftcodeErrorEmbed('UNKNOWN_ERROR');
            break;
        }
        const errorEmbed = createEmbed(errorData);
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
      const errorEmbed = createEmbed(getGiftcodeErrorEmbed('UNKNOWN_ERROR'));
      await message.reply({ embeds: [errorEmbed] });
    }
  }
};
