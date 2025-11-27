import { hasAdministratorPermission } from '../../../shared/utils/checkPermissions.js';
import { giftcodeService } from '../GiftcodeService.js';
import { createGiftcodeCreationEmbed, createWarningEmbed, createErrorEmbed, GIFTCODE_MESSAGES } from '../messages.js';
import { GIFTCODE_CONFIG } from '../config.js';
import { logger } from '../../../shared/utils/logger.js';

export default {
  name: 'giftcodeadd',
  aliases: ['gcadd', 'addgc'],
  description: 'Tạo giftcode mới (chỉ dành cho Quản trị viên)',

  async execute(message, args) {
    try {
      // Check admin permission
      if (!hasAdministratorPermission(message.member)) {
        const embed = createErrorEmbed({
          title: 'Không có quyền',
          description:
            'Bạn không có quyền Quản Trị để sử dụng lệnh này. Vui lòng thử lại hoặc liên hệ Quản Trị Viên.'
        });
        return message.reply({ embeds: [embed] });
      }

      // Validation 1: Check arguments
      const code = args[0]?.toUpperCase();
      const maxUses = parseInt(args[1]);
      const coinAmount = parseInt(args[2]);

      if (!code || isNaN(maxUses) || isNaN(coinAmount)) {
        const embed = createWarningEmbed({
          title: 'Tạo giftcode',
          description:
            '**Cách dùng:** `.giftcodeadd <mã> <số_lượt> <số_coin>`\n\n**Ví dụ:** `.giftcodeadd WELCOME 50 1000`\n\n**Giải thích:**\n• **<mã>:** Mã giftcode (tối đa 20 ký tự)\n• **<số_lượt>:** Số người có thể sử dụng (1-10000)\n• **<số_coin>:** Số coin mỗi người nhận (1-1000000)'
        });
        return message.reply({ embeds: [embed] });
      }

      // Validation 2: Code format and length
      if (code.length > GIFTCODE_CONFIG.MAX_CODE_LENGTH || !GIFTCODE_CONFIG.CODE_REGEX.test(code)) {
        const embed = createWarningEmbed(GIFTCODE_MESSAGES.ERRORS.CODE_TOO_LONG);
        return message.reply({ embeds: [embed] });
      }

      // Validation 3: Max uses range
      if (maxUses < GIFTCODE_CONFIG.MIN_MAX_USES || maxUses > GIFTCODE_CONFIG.MAX_MAX_USES) {
        const embed = createWarningEmbed(GIFTCODE_MESSAGES.ERRORS.INVALID_USES);
        return message.reply({ embeds: [embed] });
      }

      // Validation 4: Coin amount range
      if (coinAmount < GIFTCODE_CONFIG.MIN_COIN_AMOUNT || coinAmount > GIFTCODE_CONFIG.MAX_COIN_AMOUNT) {
        const embed = createWarningEmbed(GIFTCODE_MESSAGES.ERRORS.INVALID_AMOUNT);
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
        let errorEmbed;
        switch (result.error) {
          case 'INVALID_CODE':
          case 'INVALID_MAX_USES':
          case 'INVALID_COIN_AMOUNT':
            // These should be caught by validation above, but just in case
            errorEmbed = createWarningEmbed(GIFTCODE_MESSAGES.CREATE);
            break;

          case 'CODE_EXISTS':
            errorEmbed = createWarningEmbed(GIFTCODE_MESSAGES.ERRORS.CODE_EXISTS);
            break;

          case 'DATABASE_ERROR':
          default:
            errorEmbed = createErrorEmbed(GIFTCODE_MESSAGES.ERRORS.UNKNOWN_ERROR);
            break;
        }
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
      const errorEmbed = createErrorEmbed({
        title: 'Lỗi Không Xác Định',
        description: 'Bạn có thể thử lại hoặc liên hệ với Quản trị viên để được hỗ trợ.'
      });
      await message.reply({ embeds: [errorEmbed] });
    }
  }
};
