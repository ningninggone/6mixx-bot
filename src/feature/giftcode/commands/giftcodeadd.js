import { hasAdministratorPermission } from '../../../shared/utils/checkPermissions.js';
import { giftcodeService } from '../GiftcodeService.js';
import { createGiftcodeCreationEmbed, getGiftcodeErrorEmbed, getGiftcodeEmbed, GIFTCODE_MESSAGES } from '../messages.js';
import { GIFTCODE_CONFIG } from '../config.js';
import { createEmbed } from '../../../shared/utils/embed.js';
import { logger } from '../../../shared/utils/logger.js';

export default {
  name: 'giftcodeadd',
  aliases: ['gcadd', 'addgc'],
  description: 'Tạo giftcode mới (chỉ dành cho Quản trị viên)',

  async execute(message, args) {
    try {
      // Check admin permission
      if (!hasAdministratorPermission(message.member)) {
        const embed = createEmbed(getGiftcodeErrorEmbed('NO_PERMISSION'));
        return message.reply({ embeds: [embed] });
      }

      // Validation 1: Check arguments
      const code = args[0]?.toUpperCase();
      const maxUses = parseInt(args[1]);
      const coinAmount = parseInt(args[2]);

      if (!code || isNaN(maxUses) || isNaN(coinAmount)) {
        const embed = createEmbed(getGiftcodeEmbed('CREATE'));
        return message.reply({ embeds: [embed] });
      }

      // Validation 2: Code format and length
      if (code.length > GIFTCODE_CONFIG.MAX_CODE_LENGTH || !GIFTCODE_CONFIG.CODE_REGEX.test(code)) {
        const embed = createEmbed(getGiftcodeErrorEmbed('CODE_TOO_LONG'));
        return message.reply({ embeds: [embed] });
      }

      // Validation 3: Max uses range
      if (maxUses < GIFTCODE_CONFIG.MIN_MAX_USES || maxUses > GIFTCODE_CONFIG.MAX_MAX_USES) {
        const embed = createEmbed(getGiftcodeErrorEmbed('INVALID_USES'));
        return message.reply({ embeds: [embed] });
      }

      // Validation 4: Coin amount range
      if (coinAmount < GIFTCODE_CONFIG.MIN_COIN_AMOUNT || coinAmount > GIFTCODE_CONFIG.MAX_COIN_AMOUNT) {
        const embed = createEmbed(getGiftcodeErrorEmbed('INVALID_AMOUNT'));
        return message.reply({ embeds: [embed] });
      }

      // Create giftcode
      const result = await giftcodeService.createGiftcode(
        code,
        maxUses,
        coinAmount,
        message.author.id
      );

      if (!result.success) {
        let errorData;
        switch (result.error) {
          case 'INVALID_CODE':
          case 'INVALID_MAX_USES':
          case 'INVALID_COIN_AMOUNT':
            // These should be caught by validation above, but just in case
            errorData = getGiftcodeEmbed('CREATE');
            break;

          case 'CODE_EXISTS':
            errorData = getGiftcodeErrorEmbed('CODE_EXISTS');
            break;

          case 'DATABASE_ERROR':
          default:
            errorData = getGiftcodeErrorEmbed('UNKNOWN_ERROR');
            break;
        }
        const errorEmbed = createEmbed(errorData);
        return message.reply({ embeds: [errorEmbed] });
      }

      // Success - create success embed
      const embed = createGiftcodeCreationEmbed(result.giftcode);
      await message.reply({ embeds: [embed] });
    } catch (error) {
      logger.error('Lỗi lệnh giftcodeadd', error, {
        module: 'GiftcodeAddCommand',
        function: 'execute',
        user: message.author?.id
      });
      const errorEmbed = createEmbed(getGiftcodeErrorEmbed('UNKNOWN_ERROR'));
      await message.reply({ embeds: [errorEmbed] });
    }
  }
};
