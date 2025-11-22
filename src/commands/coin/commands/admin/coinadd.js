import { createErrorEmbed, createSuccessEmbed } from '../../../../utils/createEmbed.js';
import { COIN_CONFIG } from '../../utils/config.js';
import { coinService, validationService } from '../../services/index.js';
import { logger } from '../../../../utils/logger.js';

export default {
  name: 'coinadd',
  aliases: ['themcoin'],
  description: 'Thêm coin cho user (Admin only)',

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
          description: '**Cách dùng:** `.coinadd` (aliases: `themcoin`) `[@user] <số_coin>`\n\n**Ví dụ:**\n• `.coinadd @user 500` - Thêm coin cho người khác\n• `.coinadd 500` - Thêm coin cho chính mình'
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

      // Thực hiện add coin
      const result = await coinService.addCoinsAdmin(targetUser.id, amount, message.author.id);

      if (!result.success) {
        const embed = createErrorEmbed({
          title: 'Lỗi Không Xác Định',
          description: 'Bạn có thể thử lại hoặc liên hệ với Quản trị viên để được hỗ trợ.'
        });
        return message.reply({ embeds: [embed] });
      }

      // Thành công - Format giống coinbalance
      const embed = createSuccessEmbed({
        title: 'Thêm coin thành công',
        fields: [
          {
            name: 'Họ và tên:',
            value: `${targetUser}`,
            inline: false
          },
          {
            name: 'Số coin đã thêm',
            value: `**+${amount.toLocaleString()}** ${COIN_CONFIG.EMOJI_MIXX_COIN}`,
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
      logger.error('Lỗi lệnh coinadd', error, {
        module: 'CoinAddCommand',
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
