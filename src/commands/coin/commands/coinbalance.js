import {
  createSuccessEmbed,
  createErrorEmbed,
  createWarningEmbed
} from '../../../utils/createEmbed.js';
import { COIN_MESSAGES } from '../utils/messages.js';
import { COIN_CONFIG } from '../utils/config.js';
import { coinService, leaderboardService } from '../services/index.js';
import { cacheRepository, userRepository } from '../repositories/index.js';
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
          title: COIN_MESSAGES.INFO.COINBALANCE.PERMISSION_DENIED.TITLE,
          description: COIN_MESSAGES.INFO.COINBALANCE.PERMISSION_DENIED.DESCRIPTION
        });
        return message.reply({ embeds: [embed] });
      }

      // Xác định user cần xem (mention hoặc chính mình)
      const userToCheck = targetUser || message.author;

      // Lấy balance
      const balance = await coinService.getUserBalance(userToCheck.id);

      // Lấy rank
      const rankResult = await leaderboardService.getUserRank(userToCheck.id);
      const rank = rankResult.success ? rankResult.rank : null;

      // Lấy multiplier (booster)
      let multiplier = cacheRepository.getMultiplier(userToCheck.id);
      if (multiplier === null) {
        // Nếu không có trong cache, lấy từ database
        const user = await userRepository.findByUserId(userToCheck.id);
        multiplier = user?.coinMultiplier || 1.0;
        // Update cache
        cacheRepository.setMultiplier(userToCheck.id, multiplier);
      }

      // Reply với mention + embed để có tag clickable
      const embed = createSuccessEmbed({
        title: COIN_MESSAGES.INFO.COINBALANCE.TITLE,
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
            name: 'Booster hiện tại',
            value: `**x${multiplier}**`,
            inline: false
          },
          {
            name: COIN_MESSAGES.INFO.COINBALANCE.RANK_FIELD,
            value: rank ? `**#${rank}**` : '**#N/A**',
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
