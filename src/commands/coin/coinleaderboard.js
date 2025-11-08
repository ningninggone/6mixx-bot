import { ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js';
import { createSuccessEmbed, createWarningEmbed } from '../../utils/createEmbed.js';
import { COIN_MESSAGES } from '../../messages/coin.js';
import { COIN_CONFIG } from '../../config/coin.js';
import { getLeaderboard } from './utils/coinService.js';

export default {
  name: 'coinleaderboard',
  aliases: ['clb', 'leaderboard', 'topcoin', 'rank'],
  description: 'Xem bảng xếp hạng người dùng có nhiều coin nhất',

  async execute(message, args) {
    try {
      // Parse page từ args (default = 1)
      let page = 1;
      if (args[0] && !isNaN(args[0])) {
        page = Math.max(1, parseInt(args[0]));
      }

      // Lấy leaderboard
      const result = await getLeaderboard(page, COIN_CONFIG.LEADERBOARD_PAGE_SIZE);

      if (result.users.length === 0) {
        const embed = createWarningEmbed({
          title: COIN_MESSAGES.INFO.LEADERBOARD_TITLE,
          description: COIN_MESSAGES.INFO.LEADERBOARD_NO_USERS
        });
        return message.reply({ embeds: [embed] });
      }

      // Tạo description với clickable mentions
      let description = '';

      for (const user of result.users) {
        // Dùng mention format trực tiếp - Discord tự động render clickable
        const displayName = `<@${user.userId}>`;

        description += `**#${user.rank}** ${displayName} — **${user.coins.toLocaleString()}** ${COIN_CONFIG.EMOJI_VNMIXX_COIN}\n`;
      }

      // Tạo embed với footer
      const embed = createSuccessEmbed({
        title: COIN_MESSAGES.INFO.LEADERBOARD_TITLE,
        description: description.trim(),
        footer: { text: `Trang ${page}/${result.totalPages}` }
      });

      // Tạo buttons nếu có nhiều trang
      let components = [];
      if (result.totalPages > 1) {
        const row = new ActionRowBuilder().addComponents(
          new ButtonBuilder({
            customId: `coinlb_first_${message.author.id}_${page}`,
            label: '⏪ Đầu',
            style: ButtonStyle.Secondary,
            disabled: page === 1
          }),
          new ButtonBuilder({
            customId: `coinlb_prev_${message.author.id}_${page}`,
            label: '⬅️ Trước',
            style: ButtonStyle.Secondary,
            disabled: page === 1
          }),
          new ButtonBuilder({
            customId: `coinlb_next_${message.author.id}_${page}`,
            label: 'Tiếp ➡️',
            style: ButtonStyle.Secondary,
            disabled: page >= result.totalPages
          }),
          new ButtonBuilder({
            customId: `coinlb_last_${message.author.id}_${page}`,
            label: 'Cuối ⏩',
            style: ButtonStyle.Secondary,
            disabled: page >= result.totalPages
          })
        );
        components = [row];
      }

      await message.reply({ embeds: [embed], components });
    } catch (error) {
      console.error('❌ Lỗi lệnh coinleaderboard:', error);
      const errorEmbed = createWarningEmbed({
        title: COIN_MESSAGES.ERRORS.DATABASE_ERROR.title,
        description: COIN_MESSAGES.ERRORS.DATABASE_ERROR.description
      });
      await message.reply({ embeds: [errorEmbed] });
    }
  }
};
