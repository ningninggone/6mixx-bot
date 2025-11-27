import { createEmbed } from '../../../../shared/utils/embed.js';
import { createBalanceEmbed, getUtilitiesErrorEmbed } from '../messages.js';
// import { utilitiesService } from '../UtilitiesService.js';
import { User } from '../../../../database/models/User.js';
import { hasAdministratorPermission } from '../../../../shared/utils/checkPermissions.js';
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
        const embed = createEmbed(getUtilitiesErrorEmbed('PERMISSION_DENIED'));
        return message.reply({ embeds: [embed] });
      }

      // Xác định user cần xem (mention hoặc chính mình)
      const userToCheck = targetUser || message.author;

      // Lấy balance
      const { utilitiesService } = await import('../UtilitiesService.js');
      const balanceResult = await utilitiesService.getUserBalance(userToCheck.id);
      const balance = balanceResult.success ? balanceResult.balance : 0;

      // Get user data for VIP level and daily income
      const userDoc = await User.findOne({ userId: userToCheck.id }).select('vipLevel dailyIncome').lean();
      const vipLevel = userDoc?.vipLevel || 0;
      const dailyIncome = userDoc?.dailyIncome || 0;

      // Get VIP data
      const { getVipLevel } = await import('../../../../shared/constants/vip.js');
      const vipData = getVipLevel(vipLevel);

      // Tạo embed với thông tin chi tiết
      const embed = createEmbed(createBalanceEmbed({
        user: userToCheck,
        balance,
        vipLevel,
        dailyIncome,
        vipData
      }));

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

      const errorEmbed = createEmbed(getUtilitiesErrorEmbed('UNKNOWN_ERROR'));
      await message.reply({ embeds: [errorEmbed] });
    }
  }
};
