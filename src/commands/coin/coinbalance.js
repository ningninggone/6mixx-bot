import { createSuccessEmbed, createErrorEmbed } from '../../utils/createEmbed.js';
import { COIN_MESSAGES } from '../../messages/coin.js';
import { COIN_CONFIG } from '../../config/coin.js';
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

      // Reply với mention + embed để có tag clickable
      const embed = createSuccessEmbed({
        title: COIN_MESSAGES.SUCCESS.BALANCE.title,
        description: COIN_MESSAGES.SUCCESS.BALANCE.description(targetUser, balance.toLocaleString())
      });

      await message.reply({
        content: `${targetUser}, đây là số dư coin của bạn:`,
        embeds: [embed]
      });
    } catch (error) {
      console.error('❌ Lỗi lệnh coinbalance:', error);
      const errorEmbed = createErrorEmbed({
        title: COIN_MESSAGES.ERRORS.DATABASE_ERROR.title,
        description: COIN_MESSAGES.ERRORS.DATABASE_ERROR.description
      });
      await message.reply({ embeds: [errorEmbed] });
    }
  }
};
