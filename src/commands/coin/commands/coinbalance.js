import {
  createSuccessEmbed,
  createErrorEmbed,
  createWarningEmbed
} from '../../../utils/createEmbed.js';
import { COIN_MESSAGES } from '../utils/messages.js';
import { COIN_CONFIG } from '../utils/config.js';
import { coinService } from '../services/index.js';
import { User } from '../../../database/models/User.js';
import { hasAdministratorPermission } from '../../../utils/checkPermissions.js';
import { logger } from '../../../utils/logger.js';

export default {
  name: 'coinbalance',
  aliases: ['tk'],
  description: 'Xem số dư coin và xếp hạng của bạn (chỉ admin xem coin của người khác)',

  async execute(message) {
    try {
      // Kiểm tra quyền xem coin của người khác
      const targetUser = message.mentions.users.first();
      const isAdmin = hasAdministratorPermission(message.member);

      // Nếu không phải admin mà lại mention người khác -> chỉ cho xem coin của chính mình
      if (targetUser && targetUser.id !== message.author.id && !isAdmin) {
        const embed = createWarningEmbed({
          title: COIN_MESSAGES.INFO.COINBALANCE.PERMISSION_DENIED.title,
          description: COIN_MESSAGES.INFO.COINBALANCE.PERMISSION_DENIED.description
        });
        return message.reply({ embeds: [embed] });
      }

      // Xác định user cần xem (mention hoặc chính mình)
      const userToCheck = targetUser || message.author;

      // Lấy balance
      const balance = await coinService.getUserBalance(userToCheck.id);

      // Get user data for VIP level and daily income
      const userDoc = await User.findOne({ userId: userToCheck.id }).select('vipLevel dailyIncome').lean();
      const vipLevel = userDoc?.vipLevel || 0;
      const dailyIncome = userDoc?.dailyIncome || 0;

      // Get VIP data for multiplier and daily reward
      const { getVipLevel } = await import('../../../database/data/vip.js');
      const vipData = getVipLevel(vipLevel);
      const vipMultiplier = vipData?.multiplier || 1.0;
      const vipDailyReward = vipData?.dailyReward || 0;

      // Calculate total daily income: (dailyIncome + vipDailyReward) * vipMultiplier
      const totalDailyIncome = Math.floor((dailyIncome + vipDailyReward) * vipMultiplier);

      // Reply với mention + embed để có tag clickable
      const embed = createSuccessEmbed({
        title: COIN_MESSAGES.INFO.COINBALANCE.title,
        fields: [
          {
            name: COIN_MESSAGES.INFO.COINBALANCE.USERNAME_FIELD,
            value: `${userToCheck}`,
            inline: false
          },
          {
            name: COIN_MESSAGES.INFO.COINBALANCE.BALANCE_FIELD,
            value: `**${balance.toLocaleString()}** ${COIN_CONFIG.EMOJI_MIXX_COIN}`,
            inline: false
          },
          {
            name: 'VIP',
            value: `**${vipLevel}**`,
            inline: false
          },
          {
            name: 'Thu nhập hàng ngày',
            value: `**${totalDailyIncome.toLocaleString()}** ${COIN_CONFIG.EMOJI_MIXX_COIN}`,
            inline: false
          },
          {
            name: 'Hạn mức chuyển khoản',
            value: `**${vipData?.dailyTransferLimit.toLocaleString() || 0}** ${COIN_CONFIG.EMOJI_MIXX_COIN}`,
            inline: false
          },
          {
            name: 'Phí chuyển khoản',
            value: `**${((vipData?.transferFee || 0) * 100).toFixed(1)}%**`,
            inline: false
          }
        ]
      });

      await message.reply({
        embeds: [embed]
      });
    } catch (error) {
      logger.error('Lỗi lệnh coinbalance', error, {
        module: 'CoinBalanceCommand',
        function: 'execute',
        user: message.author?.id
      });
      const errorEmbed = createErrorEmbed({
        title: COIN_MESSAGES.ERRORS.DATABASE_ERROR.title,
        description: COIN_MESSAGES.ERRORS.DATABASE_ERROR.description
      });
      await message.reply({ embeds: [errorEmbed] });
    }
  }
};
