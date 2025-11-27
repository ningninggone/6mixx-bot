import { hasAdministratorPermission } from '../../../shared/utils/checkPermissions.js';
import { giftcodeService } from '../GiftcodeService.js';
import { createGiftcodePauseEmbed, getGiftcodeErrorEmbed, getGiftcodeEmbed, GIFTCODE_MESSAGES } from '../messages.js';
import { GIFTCODE_CONFIG } from '../config.js';
import { createEmbed } from '../../../shared/utils/embed.js';
import { logger } from '../../../shared/utils/logger.js';

export default {
  name: 'giftcodepause',
  aliases: ['gcpause', 'pausegc'],
  description: 'Dừng giftcode (chỉ dành cho Quản trị viên)',

  async execute(message, args) {
    try {
      // Check admin permission
      if (!hasAdministratorPermission(message.member)) {
        const embed = createEmbed(getGiftcodeErrorEmbed('NO_PERMISSION'));
        return message.reply({ embeds: [embed] });
      }
      // Validation 1: Check giftcode provided
      const code = args[0]?.toUpperCase();
      if (!code) {
        const embed = createEmbed(getGiftcodeEmbed('PAUSE'));
        return message.reply({ embeds: [embed] });
      }

      // Validate code format
      if (code.length > GIFTCODE_CONFIG.MAX_CODE_LENGTH || !GIFTCODE_CONFIG.CODE_REGEX.test(code)) {
        const embed = createEmbed(getGiftcodeErrorEmbed('INVALID_CODE'));
        return message.reply({ embeds: [embed] });
      }

      // Pause giftcode
      const result = await giftcodeService.pauseGiftcode(code, message.author.id);

      if (!result.success) {
        let errorData;
        switch (result.error) {
          case 'GIFTCODE_NOT_FOUND':
            errorData = getGiftcodeErrorEmbed('NOT_FOUND');
            break;

          case 'NOT_AUTHORIZED':
            errorData = getGiftcodeErrorEmbed('NOT_AUTHORIZED');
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
      const embed = createGiftcodePauseEmbed(code);
      await message.reply({ embeds: [embed] });
    } catch (error) {
      logger.error('Lỗi lệnh giftcodepause', error, {
        module: 'GiftcodePauseCommand',
        function: 'execute',
        user: message.author?.id
      });
      const errorEmbed = createEmbed(getGiftcodeErrorEmbed('UNKNOWN_ERROR'));
      await message.reply({ embeds: [errorEmbed] });
    }
  }
};
