import { ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js';
import { createEmbed } from '../../../../utils/createEmbed.js';
import { UTILITIES_CONFIG } from '../config.js';
// import { utilitiesService } from '../UtilitiesService.js';
import { logger } from '../../../../shared/utils/logger.js';

export default {
  name: 'coinleaderboard',
  aliases: ['bxh', 'rank', 'top'],
  description: 'Xem bảng xếp hạng theo VIP và số coin',

  async execute(message, args) {
    try {
      // Parse page từ args
      let page = 1;
      if (args[0] && !isNaN(args[0])) {
        page = Math.max(1, parseInt(args[0]));
      }

      // Lấy leaderboard (VIP + coins combined ranking)
      const { utilitiesService } = await import('../UtilitiesService.js');
      const result = await utilitiesService.getLeaderboard(page, UTILITIES_CONFIG.LEADERBOARD_PAGE_SIZE || 10);

      if (!result.success || result.users.length === 0) {
        const embed = createEmbed({
          title: 'Bảng Xếp Hạng',
          description: 'Chưa có dữ liệu xếp hạng',
          color: UTILITIES_CONFIG.COLORS.WARNING
        });
        return message.reply({ embeds: [embed] });
      }

      // Tạo description với clickable mentions
      let description = '';

      for (const user of result.users) {
        const displayName = `<@${user.userId}>`;
        description += `**#${user.rank}** ${displayName} — **VIP ${user.vipLevel}** (${user.coins.toLocaleString()} ${UTILITIES_CONFIG.EMOJIS.MIXX_COIN})\n`;
      }

      // Tạo embed với footer
      const embed = createEmbed({
        title: 'Bảng Xếp Hạng',
        description: description.trim(),
        footer: { text: `Trang ${page}/${result.totalPages}` },
        color: UTILITIES_CONFIG.COLORS.SUCCESS
      });

      // Tạo navigation buttons nếu có nhiều trang
      let components = [];
      if (result.totalPages > 1) {
        const navRow = new ActionRowBuilder().addComponents(
          new ButtonBuilder({
            customId: `leaderboard_first_${page}`,
            label: '⏪ Đầu',
            style: ButtonStyle.Secondary,
            disabled: page === 1
          }),
          new ButtonBuilder({
            customId: `leaderboard_prev_${page}`,
            label: '⬅️ Trước',
            style: ButtonStyle.Secondary,
            disabled: page === 1
          }),
          new ButtonBuilder({
            customId: `leaderboard_next_${page}`,
            label: 'Tiếp ➡️',
            style: ButtonStyle.Secondary,
            disabled: page >= result.totalPages
          }),
          new ButtonBuilder({
            customId: `leaderboard_last_${page}`,
            label: 'Cuối ⏩',
            style: ButtonStyle.Secondary,
            disabled: page >= result.totalPages
          })
        );
        components.push(navRow);
      }

      await message.reply({ embeds: [embed], components });

      logger.info('Leaderboard displayed', {
        page,
        totalUsers: result.users.length,
        totalPages: result.totalPages,
        userId: message.author.id,
        module: 'CoinLeaderboardCommand'
      });

    } catch (error) {
      logger.error('Error in coinleaderboard command', error, {
        userId: message.author.id,
        module: 'CoinLeaderboardCommand'
      });

      const errorEmbed = createEmbed({
        title: 'Lỗi không xác định',
        description: 'Bạn có thể thử lại hoặc liên hệ với Quản trị viên để được hỗ trợ.',
        color: UTILITIES_CONFIG.COLORS.ERROR
      });
      await message.reply({ embeds: [errorEmbed] });
    }
  }
};
