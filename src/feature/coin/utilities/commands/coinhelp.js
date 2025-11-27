// External dependencies
import { createErrorEmbed, createInfoEmbed } from '../../../../shared/utils/embed.js';
import { logger } from '../../../../shared/utils/logger.js';
import {
  filterCommandsByPermission,
  getAdminCommands
} from '../../../../shared/utils/helpPermissionHelper.js';
import { COIN_CONFIG } from '../../../coin/core/config.js';
import { COIN_CONFIG as COMMAND_CONFIG } from '../../../../commands/coin/utils/config.js';

export default {
  name: 'coinhelp',
  aliases: ['ch'],
  description: 'Hiển thị danh sách lệnh của hệ thống coin',

  async execute(message) {
    try {
      // Define all commands in coin module
      const allCommands = [
        'coinadd',
        'coinremove',
        'coinbalance',
        'coinleaderboard',
        'coinlog',
        'cointransfer',
        'shop',
        'buy',
        'balo',
        'giftcode',
        'giftcodelist',
        'giftcodeadd',
        'giftcodepause'
      ];

      // Get admin commands
      const adminCommands = getAdminCommands(allCommands);

      // Filter admin commands by permission
      const allowedAdminCommands = filterCommandsByPermission(
        message.member,
        adminCommands
      );

      // Build fields
      const fields = [];

      // Add ADMIN_COMMANDS field if user has permission for at least one admin command
      if (allowedAdminCommands.length > 0) {
        fields.push({
          name: 'Lệnh Quản Trị',
          value: allowedAdminCommands.map(cmd => {
            if (cmd === 'coinadd') return '`.coinadd` (`themcoin`) `[@user] <số_coin>` — Thêm coin cho user';
            if (cmd === 'coinremove') return '`.coinremove` (`trucoin`) `[@user] <số_coin>` — Trừ coin của user';
            return `\`.${cmd}\``;
          }).join('\n'),
          inline: false
        });
      }

      // Add USER_COMMANDS field (always visible)
      fields.push({
        name: 'Lệnh Người Dùng',
        value: '1. `.coinbalance` (`tk`) — Xem coin và rank của bạn\n' +
          '2. `.coinleaderboard` (`bxh`, `rank`, `top`) — Bảng xếp hạng coin\n' +
          '3. `.coinlog` (`lsgd`, `ls`) — Lịch sử giao dịch\n' +
          '4. `.cointransfer` (`ck`, `chuyenkhoan`, `gui`) `@user 100` — Chuyển coin\n' +
          '5. `.coinbalance @user` — Xem coin của người khác\n' +
          '6. `.shop` (`cuahang`) — Xem menu cửa hàng\n' +
          '7. `.shop album` — Xem cửa hàng album\n' +
          '8. `.shop booster` — Xem gói nâng cấp coin\n' +
          '9. `.buy` (`mua`) `<ID>` — Mua album hoặc upgrade\n' +
          '10. `.balo` (`tui`) — Xem balo và album đã sưu tập\n' +
          '11. `.giftcode` (`gc`) `<mã>` — Nhận coin từ giftcode\n' +
          '12. `.giftcodelist` (`gclist`) — Danh sách giftcode (có bộ lọc)\n' +
          '13. `.giftcodeadd` (`gcadd`) `<mã> <số_lượt> <số_coin>` — Tạo giftcode\n' +
          '14. `.giftcodepause` (`gcpause`) `<mã>` — Dừng giftcode',
        inline: false
      });

      // Add HOW_TO_EARN sections
      fields.push(
        {
          name: 'Từ chat',
          value: `- Nhận ngẫu nhiên **${COIN_CONFIG.COIN_AMOUNT_MIN}-${COIN_CONFIG.COIN_AMOUNT_MAX}** coin mỗi tin nhắn/2 phút\n` +
            `- Kênh premium (<#${COIN_CONFIG.PREMIUM_CHANNEL_IDS[0]}>): nhận ngẫu nhiên **${COIN_CONFIG.PREMIUM_CHANNEL_MIN}-${COIN_CONFIG.PREMIUM_CHANNEL_MAX}** coin cho mỗi tin nhắn/2 phút\n` +
            `- Kênh đặc biệt (${COIN_CONFIG.SPECIAL_CHANNEL_IDS.map(id => `<#${id}>`).join(', ')}): nhận **${COIN_CONFIG.SPECIAL_CHANNEL_BONUS}** coin cho mỗi tin nhắn`,
          inline: false
        },
        {
          name: 'Từ trò chơi nối từ',
          value: `- **Nhận ${COMMAND_CONFIG.WORDCHAIN_WORD_REWARD}** coin mỗi từ nối được\n` +
            `- **Nhận ${COMMAND_CONFIG.WORDCHAIN_WINNER_BONUS}** coin cho người thắng\n` +
            `- **Trừ ${COMMAND_CONFIG.WORDCHAIN_SEARCH_PENALTY}** coin mỗi lần search`,
          inline: false
        },
        {
          name: 'Từ Confession',
          value: `- **Nhận ${COMMAND_CONFIG.CONFESSION_APPROVE_REWARD}** coin khi confession được duyệt`,
          inline: false
        },
        {
          name: 'Từ Giftcode',
          value: '- Nhận coin từ giftcode do Quản Trị Viên tạo\n- Mỗi giftcode chỉ dùng được 1 lần',
          inline: false
        },
        {
          name: 'Nhận coin',
          value: '- Nhận coin từ người khác chuyển cho',
          inline: false
        }
      );

      const embed = createInfoEmbed({
        title: 'Hướng Dẫn Hệ Thống Coin',
        fields
      });

      await message.reply({ embeds: [embed] });
    } catch (error) {
      logger.error('[COINHELP] Command error', error, {
        module: 'CoinHelpCommand',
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
