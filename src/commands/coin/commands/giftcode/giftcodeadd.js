import { hasAdministratorPermission } from '../../../../utils/checkPermissions.js';
import {
  createSuccessEmbed,
  createErrorEmbed,
  createWarningEmbed
} from '../../../../utils/createEmbed.js';
import { giftcodeService } from '../../services/index.js';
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
      if (code.length > 20 || !/^[A-Z0-9_-]+$/i.test(code)) {
        const embed = createWarningEmbed({
          title: 'Mã giftcode quá dài',
          description: 'Mã giftcode không được vượt quá 20 ký tự.'
        });
        return message.reply({ embeds: [embed] });
      }

      // Validation 3: Max uses range
      if (maxUses < 1 || maxUses > 10000) {
        const embed = createWarningEmbed({
          title: 'Số lượt không hợp lệ',
          description: 'Số lượt sử dụng phải từ 1 đến 10,000.'
        });
        return message.reply({ embeds: [embed] });
      }

      // Validation 4: Coin amount range
      if (coinAmount < 1 || coinAmount > 1000000) {
        const embed = createWarningEmbed({
          title: 'Số coin không hợp lệ',
          description: 'Số coin phải từ 1 đến 1,000,000.'
        });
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
            errorEmbed = createWarningEmbed({
              title: 'Tạo giftcode',
              description:
                '**Cách dùng:** `.giftcodeadd <mã> <số_lượt> <số_coin>`\n\n**Ví dụ:** `.giftcodeadd WELCOME 50 1000`\n\n**Giải thích:**\n• **<mã>:** Mã giftcode (tối đa 20 ký tự)\n• **<số_lượt>:** Số người có thể sử dụng (1-10000)\n• **<số_coin>:** Số coin mỗi người nhận (1-1000000)'
            });
            break;

          case 'CODE_EXISTS':
            errorEmbed = createWarningEmbed({
              title: 'Mã giftcode đã tồn tại',
              description: 'Mã giftcode này đã tồn tại. Vui lòng chọn mã khác.'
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
        title: 'Tạo giftcode thành công',
        description: `Giftcode **${result.giftcode.code}** đã được tạo thành công!\n\n🔢 **Số lượt sử dụng tối đa:** ${result.giftcode.maxUses}\n💰 **Số coin mỗi lượt:** ${result.giftcode.coinAmount.toLocaleString()}`,
        fields: [
          {
            name: '📝 Hướng dẫn sử dụng',
            value: 'Người dùng có thể nhập `.giftcode <mã>` để nhận coin.',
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
      const errorEmbed = createErrorEmbed({
        title: 'Lỗi Không Xác Định',
        description: 'Bạn có thể thử lại hoặc liên hệ với Quản trị viên để được hỗ trợ.'
      });
      await message.reply({ embeds: [errorEmbed] });
    }
  }
};
