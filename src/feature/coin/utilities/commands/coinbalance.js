import { createSuccessEmbed, createErrorEmbed } from '../../../../utils/createEmbed.js';
import { UTILITIES_MESSAGES } from '../messages.js';
import { utilitiesService } from '../UtilitiesService.js';
import { User } from '../../../../database/models/User.js';
import { hasAdministratorPermission } from '../../../../utils/checkPermissions.js';
import { logger } from '../../../../shared/utils/logger.js';

export default {
  name: 'coinbalance',
  aliases: ['tk'],
  description: 'Xem số dư coin và xếp hạng của bạn (chỉ admin xem coin của người khác)',

  async execute(message) {
    try {
      // Kiểm tra quyền xem coin của người khác
      const targetUser = message.mentions.users.first();
      const isAdmin = hasAdministratorPermission(message.member);

      // Nếu không phải admin mà lại mention người khác -> từ chối
      if (targetUser && targetUser.id !== message.author.id && !isAdmin) {
        const embed = createErrorEmbed(UTILITIES_MESSAGES.ERRORS.PERMISSION_DENIED);
        return message.reply({ embeds: [embed] });
      }

      // Xác định user cần xem (mention hoặc chính mình)
      const userToCheck = targetUser || message.author;

      // Lấy balance
      const balanceResult = await utilitiesService.getUserBalance(userToCheck.id);
      const balance = balanceResult.success ? balanceResult.balance : 0;

      // Get user data for VIP level and daily income
      const userDoc = await User.findOne({ userId: userToCheck.id }).select('vipLevel dailyIncome').lean();
      const vipLevel = userDoc?.vipLevel || 0;
      const dailyIncome = userDoc?.dailyIncome || 0;

      // Get VIP data for multiplier and daily reward
      const { getVipLevel } = await import('../../../../database/data/vip.js');
      const vipData = getVipLevel(vipLevel);
      const vipMultiplier = vipData?.multiplier || 1.0;
      const vipDailyReward = vipData?.dailyReward || 0;

      // Calculate total daily income: (dailyIncome + vipDailyReward) * vipMultiplier
      const totalDailyIncome = Math.floor((dailyIncome + vipDailyReward) * vipMultiplier);

      // Tạo embed với thông tin chi tiết
      const embed = createSuccessEmbed({
        title: UTILITIES_MESSAGES.BALANCE.SUCCESS_TITLE,
        fields: [
          {
            name: 'Họ và tên:',
            value: `${userToCheck}`,
            inline: false
          },
          {
            name: 'Số dư hiện tại:',
            value: `**${balance.toLocaleString()}** 💰`,
            inline: false
          },
          {
            name: 'VIP',
            value: `**${vipLevel}**`,
            inline: false
          },
          {
            name: 'Thu nhập hàng ngày',
            value: `**${totalDailyIncome.toLocaleString()}** 💰`,
            inline: false
          },
          {
            name: 'Hạn mức chuyển khoản',
            value: `**${vipData?.dailyTransferLimit?.toLocaleString() || 0}** 💰`,
            inline: false
          },
          {
            name: 'Phí chuyển khoản',
            value: `**${((vipData?.transferFee || 0) * 100).toFixed(1)}%**`,
            inline: false
          }
        ]
      });

      await message.reply({ embeds: [embed] });

      logger.info('Coin balance displayed', {
        userId: message.author.id,
        targetUserId: userToCheck.id,
        balance,
        vipLevel,
        module: 'CoinBalanceCommand'
      });

    } catch (error) {
      logger.error('Error in coinbalance command', error, {
        userId: message.author.id,
        module: 'CoinBalanceCommand'
      });

      const errorEmbed = createErrorEmbed(UTILITIES_MESSAGES.ERRORS.DATABASE_ERROR);
      await message.reply({ embeds: [errorEmbed] });
    }
  }
};
