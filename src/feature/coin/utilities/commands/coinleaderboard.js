import { createEmbed } from '../../../../shared/utils/embed.js';
import { UTILITIES_CONFIG } from '../config.js';
import { createLeaderboardEmbed, createLeaderboardNavigation } from '../messages.js';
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

      // Tạo embed và navigation components
      const embed = createEmbed(createLeaderboardEmbed({
        users: result.users,
        currentPage: page,
        totalPages: result.totalPages
      }));

      const components = await createLeaderboardNavigation(page, result.totalPages, message.author.id);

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
