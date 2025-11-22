import { hasAdministratorPermission } from '../../../../utils/checkPermissions.js';
import {
  createSuccessEmbed,
  createErrorEmbed,
  createWarningEmbed
} from '../../../../utils/createEmbed.js';
import { giftcodeService } from '../../services/index.js';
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
      if (code.length > 20 || !/^[A-Z0-9_-]+$/i.test(code)) {
        const embed = createWarningEmbed({
          title: 'Mã giftcode không hợp lệ',
          description: 'Mã giftcode phải là chuỗi ký tự hợp lệ. Vui lòng kiểm tra lại.'
        });
        return message.reply({ embeds: [embed] });
      }

      // Pause giftcode
      const result = await giftcodeService.pauseGiftcode(code, message.author.id);

      if (!result.success) {
        let errorEmbed;
        switch (result.error) {
          case 'GIFTCODE_NOT_FOUND':
            errorEmbed = createWarningEmbed({
              title: 'Giftcode không tồn tại',
              description: 'Mã giftcode này không tồn tại hoặc đã bị vô hiệu hóa.'
            });
            break;

          case 'NOT_AUTHORIZED':
            errorEmbed = createErrorEmbed({
              title: 'Không có quyền',
              description: 'Chỉ người tạo giftcode hoặc Quản trị viên mới có thể dừng giftcode này.'
            });
            break;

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
      const embed = createSuccessEmbed({
        title: 'Dừng giftcode thành công',
        description: `Giftcode **${code}** đã được dừng thành công!\n\n🔒 Người dùng sẽ không thể nhận coin từ giftcode này nữa.`
      });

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
