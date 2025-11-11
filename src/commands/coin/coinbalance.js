import {
  createSuccessEmbed,
  createErrorEmbed,
  createWarningEmbed
} from '../../utils/createEmbed.js';
import { COIN_MESSAGES } from '../../messages/coin.js';
import { COIN_CONFIG } from '../../config/coin.js';
import { getUserBalance, getUserRank } from './utils/coinService.js';
import { hasAdministratorPermission } from '../../utils/checkPermissions.js';

export default {
  name: 'coinbalance',
  aliases: ['cb', 'balance', 'coins', 'tk', 'taikhoan'],
  description: 'Xem số dư coin và xếp hạng của bạn (chỉ admin xem coin của người khác)',

  async execute(message) {
    try {
      // Kiểm tra quyền xem coin của người khác
      const targetUser = message.mentions.users.first();
      const isAdmin = hasAdministratorPermission(message.member);

      // Nếu không phải admin mà lại mention người khác -> chỉ cho xem coin của chính mình
      if (targetUser && targetUser.id !== message.author.id && !isAdmin) {
        const embed = createWarningEmbed({
          title: '❌ KHÔNG ĐỦ QUYỀN',
          description: 'Chỉ Quản trị viên mới có thể xem coin của người khác.'
        });
        return message.reply({ embeds: [embed] });
      }

      // Xác định user cần xem (mention hoặc chính mình)
      const userToCheck = targetUser || message.author;
      const isSelf = userToCheck.id === message.author.id;

      // Lấy balance
      const balance = await getUserBalance(userToCheck.id);

      // Lấy rank (luôn lấy được vì đây là coin của chính mình hoặc admin xem)
      const rank = await getUserRank(userToCheck.id);

      // Reply với mention + embed để có tag clickable
      const embed = createSuccessEmbed({
        title: 'THÔNG TIN TÀI KHOẢN',
        fields: [
          {
            name: 'Họ và tên:',
            value: `${userToCheck}`,
            inline: false
          },
          {
            name: 'Số dư hiện tại:',
            value: `**${balance.toLocaleString()}** ${COIN_CONFIG.EMOJI_VNMIXX_COIN}`,
            inline: false
          },
          {
            name: 'Xếp hạng',
            value: rank ? `**#${rank}**` : '**#N/A**',
            inline: false
          }
        ]
      });

      const content = isSelf
        ? `${userToCheck}, đây là số dư coin của bạn:`
        : `${userToCheck}, ${message.author} (Admin) đã xem số dư coin của bạn:`;

      await message.reply({
        content,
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
