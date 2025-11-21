import { ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js';
import { createSuccessEmbed, createWarningEmbed } from '../../../utils/createEmbed.js';
import { COIN_MESSAGES } from '../utils/messages.js';
import { COIN_CONFIG } from '../utils/config.js';
import { leaderboardService } from '../services/index.js';
import { logger } from '../../../utils/logger.js';

export default {
  name: 'coinleaderboard',
  aliases: ['bxh', 'rank', 'top'],
  description: 'Xem bảng xếp hạng theo VIP hoặc số coin',

  async execute(message, args) {
    try {
      // Parse type và page từ args
      let type = 'coins'; // default
      let page = 1;

      // Check if first arg is type
      if (args[0] && (args[0].toLowerCase() === 'vip' || args[0].toLowerCase() === 'coins')) {
        type = args[0].toLowerCase();
        // Check if second arg is page number
        if (args[1] && !isNaN(args[1])) {
          page = Math.max(1, parseInt(args[1]));
        }
      } else if (args[0] && !isNaN(args[0])) {
        // First arg is page number
        page = Math.max(1, parseInt(args[0]));
      }

      // Lấy leaderboard theo type
      const result =
        type === 'vip'
          ? await leaderboardService.getVipLeaderboard(page, COIN_CONFIG.LEADERBOARD_PAGE_SIZE)
          : await leaderboardService.getLeaderboard(page, COIN_CONFIG.LEADERBOARD_PAGE_SIZE);

      if (!result.success || result.data.users.length === 0) {
        const embed = createWarningEmbed({
          title: COIN_MESSAGES.INFO.LEADERBOARD_TITLE,
          description: COIN_MESSAGES.INFO.LEADERBOARD_NO_USERS
        });
        return message.reply({ embeds: [embed] });
      }

      // Tạo description với clickable mentions
      let description = '';

      for (const user of result.data.users) {
        // Dùng mention format trực tiếp - Discord tự động render clickable
        const displayName = `<@${user.userId}>`;

        if (type === 'vip') {
          description += `**#${user.rank}** ${displayName} — **VIP ${user.vipLevel}** (${user.coins.toLocaleString()} ${COIN_CONFIG.EMOJI_MIXX_COIN})\n`;
        } else {
          description += `**#${user.rank}** ${displayName} — **${user.coins.toLocaleString()}** ${COIN_CONFIG.EMOJI_MIXX_COIN}\n`;
        }
      }

      // Tạo embed với footer
      const title = type === 'vip' ? '🏆 Bảng Xếp Hạng VIP' : COIN_MESSAGES.INFO.LEADERBOARD_TITLE;
      const embed = createSuccessEmbed({
        title: title,
        description: description.trim(),
        footer: { text: `Trang ${page}/${result.data.totalPages}` }
      });

      // Tạo buttons
      let components = [];

      // Navigation buttons nếu có nhiều trang
      if (result.data.totalPages > 1) {
        const navRow = new ActionRowBuilder().addComponents(
          new ButtonBuilder({
            customId: `coinlb_first_${type}_${page}`,
            label: '⏪ Đầu',
            style: ButtonStyle.Secondary,
            disabled: page === 1
          }),
          new ButtonBuilder({
            customId: `coinlb_prev_${type}_${page}`,
            label: '⬅️ Trước',
            style: ButtonStyle.Secondary,
            disabled: page === 1
          }),
          new ButtonBuilder({
            customId: `coinlb_next_${type}_${page}`,
            label: 'Tiếp ➡️',
            style: ButtonStyle.Secondary,
            disabled: page >= result.data.totalPages
          }),
          new ButtonBuilder({
            customId: `coinlb_last_${type}_${page}`,
            label: 'Cuối ⏩',
            style: ButtonStyle.Secondary,
            disabled: page >= result.data.totalPages
          })
        );
        components.push(navRow);
      }

      // Type switch buttons
      const typeRow = new ActionRowBuilder().addComponents(
        new ButtonBuilder({
          customId: `coinlb_type_vip_${page}`,
          label: '⭐ VIP',
          style: type === 'vip' ? ButtonStyle.Primary : ButtonStyle.Secondary
        }),
        new ButtonBuilder({
          customId: `coinlb_type_coins_${page}`,
          label: '💰 MixxCoin',
          style: type === 'coins' ? ButtonStyle.Primary : ButtonStyle.Secondary
        })
      );
      components.push(typeRow);

      await message.reply({ embeds: [embed], components });
    } catch (error) {
      logger.error('Lỗi lệnh coinleaderboard', error, {
        module: 'CoinLeaderboardCommand',
        function: 'execute',
        user: message.author?.id
      });
      const errorEmbed = createWarningEmbed({
        title: COIN_MESSAGES.ERRORS.DATABASE_ERROR.title,
        description: COIN_MESSAGES.ERRORS.DATABASE_ERROR.description
      });
      await message.reply({ embeds: [errorEmbed] });
    }
  }
};
