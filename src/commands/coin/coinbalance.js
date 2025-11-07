import { createSuccessEmbed, createErrorEmbed } from '../../utils/createEmbed.js';
import { COIN_MESSAGES } from '../../messages/coin.js';
import { getUserBalance } from './utils/coinService.js';

export default {
  name: 'coinbalance',
  aliases: ['cb', 'balance', 'coins'],
  description: 'Xem số dư coin của bạn hoặc người khác',

  async execute(message) {
    try {
      // Xác định user cần xem (mention hoặc chính mình)
      const targetUser = message.mentions.users.first() || message.author;

      // Lấy balance
      const balance = await getUserBalance(targetUser.id);

      // Tạo embed
      const embed = createSuccessEmbed({
        title: COIN_MESSAGES.BALANCE.SUCCESS.TITLE,
        description: COIN_MESSAGES.BALANCE.SUCCESS.DESCRIPTION(
          targetUser.toString(),
          balance.toLocaleString()
        )
      });

      await message.reply({ embeds: [embed] });
    } catch (error) {
      console.error('❌ Lỗi lệnh coinbalance:', error);
      const errorEmbed = createErrorEmbed({
        title: COIN_MESSAGES.ERRORS.DATABASE_ERROR.TITLE,
        description: COIN_MESSAGES.ERRORS.DATABASE_ERROR.DESCRIPTION
      });
      await message.reply({ embeds: [errorEmbed] });
    }
  }
};
