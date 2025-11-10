import { createSuccessEmbed, createWarningEmbed } from '../../../utils/createEmbed.js';
import { COIN_MESSAGES } from '../../../messages/coin.js';
import { COIN_CONFIG } from '../../../config/coin.js';
import { getLeaderboard, getLeaderboardTotalPages } from './coinService.js';

/**
 * Handle coin leaderboard pagination buttons
 * @param {ButtonInteraction} interaction - Discord button interaction
 */
export async function handleCoinLeaderboardButtons(interaction) {
  const customId = interaction.customId;

  // Parse customId: coinlb_[action]_{userId}_{currentPage} where action is first/prev/next/last
  const parts = customId.split('_');
  if (parts.length !== 4) return false;

  const action = parts[1]; // 'first', 'prev', 'next', or 'last'
  const userId = parts[2];
  const currentPage = parseInt(parts[3]);

  // Check if user is the one who created the leaderboard
  if (interaction.user.id !== userId) {
    if (interaction.replied) {
      await interaction.followUp({
        content: '❌ Bạn không thể sử dụng nút này!',
        ephemeral: true
      });
    } else {
      await interaction.reply({
        content: '❌ Bạn không thể sử dụng nút này!',
        ephemeral: true
      });
    }
    return true;
  }

  // Calculate new page
  let newPage = currentPage;
  if (action === 'first') {
    newPage = 1;
  } else if (action === 'prev') {
    newPage = Math.max(1, currentPage - 1);
  } else if (action === 'next') {
    newPage = currentPage + 1;
  }

  // For 'last' action, get total pages directly
  if (action === 'last') {
    newPage = await getLeaderboardTotalPages(COIN_CONFIG.LEADERBOARD_PAGE_SIZE);
  }

  // Get new leaderboard data
  const result = await getLeaderboard(newPage, COIN_CONFIG.LEADERBOARD_PAGE_SIZE);

  if (result.users.length === 0) {
    const embed = createWarningEmbed({
      title: COIN_MESSAGES.INFO.LEADERBOARD_TITLE,
      description: COIN_MESSAGES.INFO.LEADERBOARD_NO_USERS
    });

    await interaction.update({
      embeds: [embed],
      components: []
    });
    return true;
  }

  // Tạo description với clickable mentions
  let description = '';

  for (const user of result.users) {
    // Dùng mention format trực tiếp - Discord tự động render clickable
    const displayName = `<@${user.userId}>`;

    description += `**#${user.rank}** ${displayName} — **${user.coins.toLocaleString()}** ${COIN_CONFIG.EMOJI_VNMIXX_COIN}\n`;
  }

  // Create embed với footer
  const embed = createSuccessEmbed({
    title: COIN_MESSAGES.INFO.LEADERBOARD_TITLE,
    description: description.trim(),
    footer: { text: `Trang ${result.currentPage}/${result.totalPages}` }
  });

  // Create buttons
  const { ActionRowBuilder, ButtonBuilder, ButtonStyle } = await import('discord.js');

  const components = [];
  if (result.totalPages > 1) {
    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder({
        customId: `coinlb_first_${userId}_${result.currentPage}`,
        label: '⏪ Đầu',
        style: ButtonStyle.Secondary,
        disabled: result.currentPage === 1
      }),
      new ButtonBuilder({
        customId: `coinlb_prev_${userId}_${result.currentPage}`,
        label: '⬅️ Trước',
        style: ButtonStyle.Secondary,
        disabled: result.currentPage === 1
      }),
      new ButtonBuilder({
        customId: `coinlb_next_${userId}_${result.currentPage}`,
        label: 'Tiếp ➡️',
        style: ButtonStyle.Secondary,
        disabled: result.currentPage >= result.totalPages
      }),
      new ButtonBuilder({
        customId: `coinlb_last_${userId}_${result.currentPage}`,
        label: 'Cuối ⏩',
        style: ButtonStyle.Secondary,
        disabled: result.currentPage >= result.totalPages
      })
    );
    components.push(row);
  }

  try {
    if (interaction.replied) {
      await interaction.followUp({
        embeds: [embed],
        components,
        ephemeral: true
      });
    } else {
      await interaction.update({
        embeds: [embed],
        components
      });
    }
  } catch (error) {
    // Handle different types of interaction errors
    const errorCode = error.code;
    const errorMessage = error.message?.toLowerCase() || '';

    // Only fallback for truly expired/unknown interactions
    if (errorCode === 10062 || errorMessage.includes('unknown interaction')) {
      try {
        await interaction.followUp({
          embeds: [embed],
          components,
          ephemeral: true
        });
      } catch {
        try {
          await interaction.reply({
            embeds: [embed],
            components,
            ephemeral: true
          });
        } catch (replyError) {
          console.error('❌ Không thể update leaderboard buttons:', replyError.message);
        }
      }
    } else if (errorCode === 40060 || errorMessage.includes('already been acknowledged')) {
      // Interaction already handled - this is expected, just log quietly
      console.log('ℹ️ Interaction already acknowledged, skipping update');
    } else {
      // Other errors - log them
      console.error('❌ Lỗi update leaderboard:', error.message);
    }
  }

  return true;
}
