import { hasAdministratorPermission } from '../../../shared/utils/checkPermissions.js';
import { giftcodeService } from '../GiftcodeService.js';
import { createGiftcodePauseEmbed, createWarningEmbed, createErrorEmbed, GIFTCODE_MESSAGES } from '../messages.js';
import { GIFTCODE_CONFIG } from '../config.js';
import { logger } from '../../../shared/utils/logger.js';

export default {
  name: 'giftcodepause',
  aliases: ['gcpause', 'pausegc'],
  description: 'Dừng giftcode (chỉ dành cho Quản trị viên)',

  async execute(message, args) {
    try {
      // Check admin permission
      if (!hasAdministratorPermission(message.member)) {
        const embed = createErrorEmbed({
          title: 'Không có quyền',
          description: 'Bạn không có quyền Quản trị viên để sử dụng lệnh này. Vui lòng thử lại hoặc liên hệ Quản Trị Viên.'
        });
        return message.reply({ embeds: [embed] });
      }
      // Validation 1: Check giftcode provided
      const code = args[0]?.toUpperCase();
      if (!code) {
        const embed = createWarningEmbed({
          title: 'Dừng giftcode',
          description: '**Cách dùng:** `.giftcodepause <mã_giftcode>`\n\n**Ví dụ:** `.giftcodepause WELCOME2024`\n\n**Lưu ý:** Chỉ người tạo hoặc Admin mới có thể dừng giftcode.'
        });
        return message.reply({ embeds: [embed] });
      }

      // Validate code format
      if (code.length > GIFTCODE_CONFIG.MAX_CODE_LENGTH || !GIFTCODE_CONFIG.CODE_REGEX.test(code)) {
        const embed = createWarningEmbed(GIFTCODE_MESSAGES.ERRORS.INVALID_CODE);
        return message.reply({ embeds: [embed] });
      }

      // Pause giftcode
      const result = await giftcodeService.pauseGiftcode(code, message.author.id);

      if (!result.success) {
        let errorEmbed;
        switch (result.error) {
          case 'GIFTCODE_NOT_FOUND':
            errorEmbed = createWarningEmbed(GIFTCODE_MESSAGES.ERRORS.NOT_FOUND);
            break;

          case 'NOT_AUTHORIZED':
            errorEmbed = createErrorEmbed(GIFTCODE_MESSAGES.ERRORS.NOT_AUTHORIZED);
            break;

          case 'DATABASE_ERROR':
          default:
            errorEmbed = createErrorEmbed(GIFTCODE_MESSAGES.ERRORS.UNKNOWN_ERROR);
            break;
        }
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
      const errorEmbed = createErrorEmbed({
        title: 'Lỗi Không Xác Định',
        description: 'Bạn có thể thử lại hoặc liên hệ với Quản trị viên để được hỗ trợ.'
      });
      await message.reply({ embeds: [errorEmbed] });
    }
  }
};
