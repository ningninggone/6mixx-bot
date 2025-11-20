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
  name: 'giftcodepause',
  aliases: ['gcpause', 'pausegc'],
  description: 'Dừng giftcode (chỉ dành cho Quản trị viên)',

  async execute(message, args) {
    try {
      // Check admin permission
      if (!hasAdministratorPermission(message.member)) {
        const embed = createErrorEmbed({
          title: COIN_MESSAGES.PERMISSIONS.NO_PERMISSION.title,
          description: COIN_MESSAGES.PERMISSIONS.NO_PERMISSION.description('Quản trị viên')
        });
        return message.reply({ embeds: [embed] });
      }
      // Validation 1: Check giftcode provided
      const code = args[0]?.toUpperCase();
      if (!code) {
        const embed = createWarningEmbed({
          title: COIN_MESSAGES.GIFTCODE.PAUSE.USAGE.title,
          description: COIN_MESSAGES.GIFTCODE.PAUSE.USAGE.description
        });
        return message.reply({ embeds: [embed] });
      }

      // Validate code format
      if (code.length > 20 || !/^[A-Z0-9_-]+$/i.test(code)) {
        const embed = createWarningEmbed(COIN_MESSAGES.GIFTCODE.ERRORS.INVALID_CODE);
        return message.reply({ embeds: [embed] });
      }

      // Pause giftcode
      const result = await giftcodeService.pauseGiftcode(code, message.author.id);

      if (!result.success) {
        let errorEmbed;
        switch (result.error) {
          case 'GIFTCODE_NOT_FOUND':
            errorEmbed = createWarningEmbed(COIN_MESSAGES.GIFTCODE.ERRORS.NOT_FOUND);
            break;

          case 'NOT_AUTHORIZED':
            errorEmbed = createErrorEmbed(COIN_MESSAGES.GIFTCODE.PAUSE.ERRORS.NOT_AUTHORIZED);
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
        title: COIN_MESSAGES.GIFTCODE.PAUSE.SUCCESS.title,
        description: COIN_MESSAGES.GIFTCODE.PAUSE.SUCCESS.description(code)
      });

      await message.reply({ embeds: [embed] });
    } catch (error) {
      logger.error('Lỗi lệnh giftcodepause', error, {
        module: 'GiftcodePauseCommand',
        function: 'execute',
        user: message.author?.id
      });
      const errorEmbed = createErrorEmbed(COIN_MESSAGES.ERRORS.DATABASE_ERROR);
      await message.reply({ embeds: [errorEmbed] });
    }
  }
};
