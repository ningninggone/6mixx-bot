import { hasAdministratorPermission } from '../../../../utils/checkPermissions.js';
import {
  createSuccessEmbed,
  createErrorEmbed,
  createWarningEmbed
} from '../../../../utils/createEmbed.js';
import { giftcodeService } from '../../services/index.js';
import { COIN_MESSAGES } from '../../utils/messages.js';
import { logger } from '../../../../utils/logger.js';

export default {
  name: 'giftcodeadd',
  aliases: ['gcadd', 'addgc'],
  description: 'Tạo giftcode mới (chỉ dành cho Quản trị viên)',

  async execute(message, args) {
    try {
      // Check admin permission
      if (!hasAdministratorPermission(message.member)) {
        const embed = createErrorEmbed({
          title: COIN_MESSAGES.PERMISSIONS.NO_PERMISSION.title,
          description: COIN_MESSAGES.PERMISSIONS.NO_PERMISSION.description('Quản Trị')
        });
        return message.reply({ embeds: [embed] });
      }

      // Validation 1: Check arguments
      const code = args[0]?.toUpperCase();
      const maxUses = parseInt(args[1]);
      const coinAmount = parseInt(args[2]);

      if (!code || isNaN(maxUses) || isNaN(coinAmount)) {
        const embed = createWarningEmbed({
          title: COIN_MESSAGES.GIFTCODE.ADMIN.USAGE.title,
          description: COIN_MESSAGES.GIFTCODE.ADMIN.USAGE.description
        });
        return message.reply({ embeds: [embed] });
      }

      // Validation 2: Code format and length
      if (code.length > 20 || !/^[A-Z0-9_-]+$/i.test(code)) {
        const embed = createWarningEmbed(
          COIN_MESSAGES.GIFTCODE.ADMIN.VALIDATION.INVALID_CODE_LENGTH
        );
        return message.reply({ embeds: [embed] });
      }

      // Validation 3: Max uses range
      if (maxUses < 1 || maxUses > 10000) {
        const embed = createWarningEmbed(COIN_MESSAGES.GIFTCODE.ADMIN.VALIDATION.INVALID_MAX_USES);
        return message.reply({ embeds: [embed] });
      }

      // Validation 4: Coin amount range
      if (coinAmount < 1 || coinAmount > 1000000) {
        const embed = createWarningEmbed(
          COIN_MESSAGES.GIFTCODE.ADMIN.VALIDATION.INVALID_COIN_AMOUNT
        );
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
            errorEmbed = createWarningEmbed(COIN_MESSAGES.GIFTCODE.ADMIN.USAGE);
            break;

          case 'CODE_EXISTS':
            errorEmbed = createWarningEmbed(COIN_MESSAGES.GIFTCODE.ADMIN.CREATE.CODE_EXISTS);
            break;

          case 'DATABASE_ERROR':
          default:
            errorEmbed = createErrorEmbed(COIN_MESSAGES.ERRORS.DATABASE_ERROR);
            break;
        }
        return message.reply({ embeds: [errorEmbed] });
      }

      // Success - create success embed
      const embed = createSuccessEmbed({
        title: COIN_MESSAGES.GIFTCODE.ADMIN.CREATE.SUCCESS.title,
        description: COIN_MESSAGES.GIFTCODE.ADMIN.CREATE.SUCCESS.description(
          result.giftcode.code,
          result.giftcode.maxUses,
          result.giftcode.coinAmount
        ),
        fields: [
          {
            name: '📝 Hướng dẫn sử dụng',
            value: COIN_MESSAGES.GIFTCODE.ADMIN.CREATE.SUCCESS.USAGE_INFO,
            inline: false
          }
        ]
      });

      await message.reply({ embeds: [embed] });
    } catch (error) {
      logger.error('Lỗi lệnh giftcodeadd', error, {
        module: 'GiftcodeAddCommand',
        function: 'execute',
        user: message.author?.id
      });
      const errorEmbed = createErrorEmbed(COIN_MESSAGES.ERRORS.DATABASE_ERROR);
      await message.reply({ embeds: [errorEmbed] });
    }
  }
};
