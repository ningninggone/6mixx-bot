import { createErrorEmbed, createSuccessEmbed } from '../../../../utils/createEmbed.js';
import { COIN_CONFIG } from '../../utils/config.js';
import { coinService, validationService } from '../../services/index.js';
import { logger } from '../../../../utils/logger.js';

export default {
  name: 'coinremove',
  aliases: ['trucoin'],
  description: 'Trừ coin của user (Admin only)',

  async execute(message, args) {
    try {
      // Check permission - Silent fail
      const permCheck = validationService.validateAdminPermission(message.member);
      if (!permCheck.success) {
        return; // Silent fail
      }

      // Parse arguments
      // Nếu không tag ai thì tự áp dụng cho chính mình
      const targetUser = message.mentions.users.first() || message.author;
      const amountStr = targetUser === message.author ? args[0] : args[1];

      // Validation
      if (!amountStr) {
        const embed = createErrorEmbed({
          title: 'Cú pháp sai',
          description: '**Cách dùng:** `.coinremove` (aliases: `trucoin`) `[@user] <số_coin>`\n\n**Ví dụ:**\n• `.coinremove @user 100` - Trừ coin của người khác\n• `.coinremove 100` - Trừ coin của chính mình'
        });
        return message.reply({ embeds: [embed] });
      }

      // Parse amount
      const amount = parseInt(amountStr);
      const amountValidation = validationService.validateAmount(amount, 1);
      if (!amountValidation.success) {
        const embed = createErrorEmbed({
          title: 'Số lượng không hợp lệ',
          description: 'Số coin phải là số dương.'
        });
        return message.reply({ embeds: [embed] });
      }

      // Thực hiện remove coin
      const result = await coinService.removeCoinsAdmin(targetUser.id, amount, message.author.id);

      if (!result.success) {
        if (result.error === 'INSUFFICIENT_BALANCE') {
          const embed = createErrorEmbed({
            title: 'Không đủ coin để trừ',
            description: `${targetUser.toString()} chỉ có **${result.currentBalance.toLocaleString()}** coin, không thể trừ **${amount.toLocaleString()}** coin`
          });
          return message.reply({ embeds: [embed] });
        } else {
          const embed = createErrorEmbed({
            title: 'Lỗi Không Xác Định',
            description: 'Bạn có thể thử lại hoặc liên hệ với Quản trị viên để được hỗ trợ.'
          });
          return message.reply({ embeds: [embed] });
        }
      }

      // Thành công - Format giống coinbalance
      const embed = createSuccessEmbed({
        title: 'Trừ coin thành công',
        fields: [
          {
            name: 'Họ và tên:',
            value: `${targetUser}`,
            inline: false
          },
          {
            name: 'Số coin đã trừ',
            value: `**-${amount.toLocaleString()}** ${COIN_CONFIG.EMOJI_MIXX_COIN}`,
            inline: false
          },
          {
            name: 'Số dư hiện tại:',
            value: `**${result.newBalance.toLocaleString()}** ${COIN_CONFIG.EMOJI_MIXX_COIN}`,
            inline: false
          }
        ]
      });

      await message.reply({ embeds: [embed] });
    } catch (error) {
      logger.error('Lỗi lệnh coinremove', error, {
        module: 'CoinRemoveCommand',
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

