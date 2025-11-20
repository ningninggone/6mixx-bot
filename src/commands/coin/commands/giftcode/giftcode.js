import {
  createSuccessEmbed,
  createErrorEmbed,
  createWarningEmbed
} from '../../../../utils/createEmbed.js';
import { giftcodeService } from '../../services/index.js';
import { COIN_MESSAGES } from '../../utils/messages.js';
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
          title: COIN_MESSAGES.GIFTCODE.USAGE.title,
          description: COIN_MESSAGES.GIFTCODE.USAGE.description
        });
        return message.reply({ embeds: [embed] });
      }

      // Validate code format
      if (code.length > 20 || !/^[A-Z0-9_-]+$/i.test(code)) {
        const embed = createWarningEmbed(COIN_MESSAGES.GIFTCODE.ERRORS.INVALID_CODE);
        return message.reply({ embeds: [embed] });
      }

      // Use giftcode
      const result = await giftcodeService.useGiftcode(code, message.author.id);

      if (!result.success) {
        let errorEmbed;
        switch (result.error) {
          case 'INVALID_CODE':
            errorEmbed = createWarningEmbed(COIN_MESSAGES.GIFTCODE.ERRORS.INVALID_CODE);
            break;

          case 'GIFTCODE_NOT_FOUND_OR_EXHAUSTED': {
            // Check if giftcode exists but is exhausted
            const infoResult = await giftcodeService.getGiftcodeInfo(code);
            if (infoResult.success && infoResult.data.isExhausted) {
              errorEmbed = createWarningEmbed(COIN_MESSAGES.GIFTCODE.ERRORS.EXHAUSTED);
            } else {
              errorEmbed = createWarningEmbed(COIN_MESSAGES.GIFTCODE.ERRORS.NOT_FOUND);
            }
            break;
          }

          case 'ALREADY_USED':
            errorEmbed = createWarningEmbed(COIN_MESSAGES.GIFTCODE.ERRORS.ALREADY_USED);
            break;

          case 'COIN_AWARD_FAILED':
          case 'DATABASE_ERROR':
          default:
            errorEmbed = createErrorEmbed(COIN_MESSAGES.GIFTCODE.ERRORS.DATABASE_ERROR);
            break;
        }
        return message.reply({ embeds: [errorEmbed] });
      }

      // Success - create success embed
      const fields = [
        {
          name: COIN_MESSAGES.GIFTCODE.SUCCESS.REMAINING_FIELD,
          value: result.data.isExhausted
            ? '🚫 **Hết lượt**'
            : `**${result.data.remainingUses}** lượt`,
          inline: true
        }
      ];

      if (result.data.isExhausted) {
        fields.push({
          name: COIN_MESSAGES.GIFTCODE.SUCCESS.EXHAUSTED_FIELD,
          value: '🎉 **Giftcode đã được sử dụng hết!**',
          inline: false
        });
      }

      const embed = createSuccessEmbed({
        title: COIN_MESSAGES.GIFTCODE.SUCCESS.title,
        description: COIN_MESSAGES.GIFTCODE.SUCCESS.description(
          message.author.toString(),
          result.data.code,
          result.data.coinAmount,
          result.data.newBalance
        ),
        fields
      });

      await message.reply({ embeds: [embed] });
    } catch (error) {
      logger.error('Lỗi lệnh giftcode', error, {
        module: 'GiftcodeCommand',
        function: 'execute',
        user: message.author?.id
      });
      const errorEmbed = createErrorEmbed(COIN_MESSAGES.GIFTCODE.ERRORS.DATABASE_ERROR);
      await message.reply({ embeds: [errorEmbed] });
    }
  }
};
