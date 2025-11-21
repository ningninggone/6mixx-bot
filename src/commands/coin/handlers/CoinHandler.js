import { ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js';
import {
  createSuccessEmbed,
  createWarningEmbed,
  createInfoEmbed
} from '../../../utils/createEmbed.js';
import { leaderboardService, transactionService } from '../services/index.js';
import { COIN_MESSAGES } from '../utils/messages.js';
import { COIN_CONFIG } from '../utils/config.js';
import { formatDate } from '../utils/helpers.js';
import { logger } from '../../../utils/logger.js';

/**
 * CoinHandler - Handle coin button interactions
 * Singleton pattern
 */
class CoinHandler {
  /**
   * Handle leaderboard button interactions
   * @param {ButtonInteraction} interaction - Discord button interaction
   * @returns {Promise<boolean>} True if handled
   */
  async handleLeaderboardButton(interaction) {
    try {
      const customId = interaction.customId;
      const parts = customId.split('_');
      if (parts.length !== 3 || parts[0] !== 'coinlb') return false;

      const action = parts[1]; // 'first', 'prev', 'next', 'last'
      const currentPage = parseInt(parts[2]);

      // Calculate new page
      let newPage = currentPage;
      if (action === 'first') {
        newPage = 1;
      } else if (action === 'prev') {
        newPage = Math.max(1, currentPage - 1);
      } else if (action === 'next') {
        newPage = currentPage + 1;
      } else if (action === 'last') {
        newPage = await leaderboardService.getTotalPages(COIN_CONFIG.LEADERBOARD_PAGE_SIZE);
      }

      // Get new leaderboard data
      const result = await leaderboardService.getLeaderboard(
        newPage,
        COIN_CONFIG.LEADERBOARD_PAGE_SIZE
      );

      if (!result.success || result.data.users.length === 0) {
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

      // Create description
      let description = '';
      for (const user of result.data.users) {
        const displayName = `<@${user.userId}>`;
        description += `**#${user.rank}** ${displayName} — **${user.coins.toLocaleString()}** ${COIN_CONFIG.EMOJI_MIXX_COIN}\n`;
      }

      // Create embed
      const embed = createSuccessEmbed({
        title: COIN_MESSAGES.INFO.LEADERBOARD_TITLE,
        description: description.trim(),
        footer: { text: `Trang ${result.data.currentPage}/${result.data.totalPages}` }
      });

      // Create buttons
      const components = [];
      if (result.data.totalPages > 1) {
        const row = new ActionRowBuilder().addComponents(
          new ButtonBuilder({
            customId: `coinlb_first_${result.data.currentPage}`,
            label: '⏪ Đầu',
            style: ButtonStyle.Secondary,
            disabled: result.data.currentPage === 1
          }),
          new ButtonBuilder({
            customId: `coinlb_prev_${result.data.currentPage}`,
            label: '⬅️ Trước',
            style: ButtonStyle.Secondary,
            disabled: result.data.currentPage === 1
          }),
          new ButtonBuilder({
            customId: `coinlb_next_${result.data.currentPage}`,
            label: 'Tiếp ➡️',
            style: ButtonStyle.Secondary,
            disabled: result.data.currentPage >= result.data.totalPages
          }),
          new ButtonBuilder({
            customId: `coinlb_last_${result.data.currentPage}`,
            label: 'Cuối ⏩',
            style: ButtonStyle.Secondary,
            disabled: result.data.currentPage >= result.data.totalPages
          })
        );
        components.push(row);
      }

      // Update interaction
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
        const errorCode = error.code;
        const errorMessage = error.message?.toLowerCase() || '';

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
              logger.error('Không thể update leaderboard buttons', replyError, {
                module: 'CoinHandler',
                function: 'handleLeaderboardButton',
                user: interaction.user?.id
              });
            }
          }
        } else if (errorCode === 40060 || errorMessage.includes('already been acknowledged')) {
          logger.info('Interaction already acknowledged, skipping update', {
            module: 'CoinHandler',
            function: 'handleLeaderboardButton',
            user: interaction.user?.id
          });
        } else {
          logger.error('Lỗi update leaderboard', error, {
            module: 'CoinHandler',
            function: 'handleLeaderboardButton',
            user: interaction.user?.id
          });
        }
      }

      return true;
    } catch (error) {
      logger.error('[CoinHandler] Error handling leaderboard button', error, {
        module: 'CoinHandler',
        function: 'handleLeaderboardButton',
        user: interaction.user?.id
      });
      return false;
    }
  }

  /**
   * Handle log button interactions
   * @param {ButtonInteraction} interaction - Discord button interaction
   * @returns {Promise<boolean>} True if handled
   */
  async handleLogButton(interaction) {
    try {
      const customId = interaction.customId;
      const parts = customId.split('_');
      if (parts.length < 4 || parts[0] !== 'coinlog') return false;

      const action = parts[1];
      let filter = parts[2];
      const targetUserId = parts[3];
      let currentPage = 1;

      // Handle navigation buttons
      if (['first', 'prev', 'next', 'last'].includes(action) && parts.length >= 5) {
        currentPage = parseInt(parts[4]);
      }

      // Handle filter change
      if (action === 'filter') {
        currentPage = 1;
      }

      // Calculate new page
      let newPage = currentPage;
      const initialResult = await transactionService.getTransactionHistory(
        targetUserId,
        filter,
        1,
        10,
        interaction.guild
      );

      if (!initialResult.success || initialResult.data.totalTransactions === 0) {
        const embed = createWarningEmbed({
          title: 'Không có giao dịch',
          description: 'Không có giao dịch nào cho bộ lọc này.'
        });

        // Giữ filter buttons để user có thể chuyển sang filter khác
        const filterRow = this.#createFilterButtons(filter, targetUserId);

        await interaction.update({
          embeds: [embed],
          components: [filterRow]
        });
        return true;
      }

      switch (action) {
        case 'first':
          newPage = 1;
          break;
        case 'prev':
          newPage = Math.max(1, currentPage - 1);
          break;
        case 'next':
          newPage = Math.min(initialResult.data.totalPages, currentPage + 1);
          break;
        case 'last':
          newPage = initialResult.data.totalPages;
          break;
        case 'filter':
          newPage = 1;
          break;
      }

      // Get new data
      const result = await transactionService.getTransactionHistory(
        targetUserId,
        filter,
        newPage,
        10,
        interaction.guild
      );

      // Get target user info
      let targetUsername = 'Unknown';
      try {
        const targetUser = await interaction.guild.members.fetch(targetUserId).catch(() => null);
        targetUsername = targetUser?.user?.username || targetUserId;
      } catch {
        // Keep default
      }

      // Create embed
      const filterText =
        filter === 'all' ? 'Tất cả' : filter === 'incoming' ? 'Nhận vào' : 'Chuyển đi';
      const embed = createInfoEmbed({
        title: `📊 Lịch sử giao dịch ${targetUsername}`,
        fields: [],
        footer: {
          text: `Trang ${result.data.currentPage}/${result.data.totalPages} | Bộ lọc: ${filterText} | Tổng: ${result.data.totalTransactions} giao dịch`
        },
        hasTimestamp: true
      });

      // Add fields for each transaction
      const fields = result.data.transactions.map(tx =>
        this.#createTransactionField(tx, targetUserId)
      );
      embed.addFields(fields);

      // Create buttons
      const navRow = this.#createNavigationButtons(
        filter,
        targetUserId,
        result.data.currentPage,
        result.data.totalPages
      );
      const filterRow = this.#createFilterButtons(filter, targetUserId);

      await interaction.update({
        embeds: [embed],
        components: [navRow, filterRow]
      });

      return true;
    } catch (error) {
      logger.error('[CoinHandler] Error handling log button', error, {
        module: 'CoinHandler',
        function: 'handleLogButton',
        user: interaction.user?.id
      });
      return false;
    }
  }

  /**
   * Create transaction field for embed
   * @private
   */
  #createTransactionField(transaction, userId) {
    const timestamp = formatDate(transaction.createdAt);
    const absAmount = Math.abs(transaction.amount).toLocaleString();

    let description = '';

    // Check if this is a shop purchase transaction (any type with 'Mua ' prefix)
    if (transaction.description && transaction.description.startsWith('Mua ')) {
      description = `➖ ${transaction.description}\nSố tiền: ${absAmount}${COIN_CONFIG.EMOJI_MIXX_COIN}`;
    } else {
      switch (transaction.type) {
        case 'transfer':
          if (transaction.fromUserId === userId) {
            const toUserDisplay = transaction.toUserDisplay || `<@${transaction.toUserId}>`;
            description = `➖ Chuyển tiền tới ${toUserDisplay}\nSố tiền: ${absAmount}${COIN_CONFIG.EMOJI_MIXX_COIN}`;
          } else {
            const fromUserDisplay = transaction.fromUserDisplay || `<@${transaction.fromUserId}>`;
            description = `➕ Nhận tiền từ ${fromUserDisplay}\nSố tiền: ${absAmount}${COIN_CONFIG.EMOJI_MIXX_COIN}`;
          }
          break;

        case 'admin_add': {
          const adminAddDisplay =
            transaction.description && transaction.description !== 'Quản trị viên'
              ? `<@${transaction.description}>`
              : 'Quản trị viên';
          description = `➕ Cộng tiền bởi ${adminAddDisplay}\nSố tiền: ${absAmount}${COIN_CONFIG.EMOJI_MIXX_COIN}`;
          break;
        }

        case 'admin_remove': {
          const adminRemoveDisplay =
            transaction.description && transaction.description !== 'Quản trị viên'
              ? `<@${transaction.description}>`
              : 'Quản trị viên';
          description = `➖ Trừ tiền bởi ${adminRemoveDisplay}\nSố tiền: ${absAmount}${COIN_CONFIG.EMOJI_MIXX_COIN}`;
          break;
        }

        case 'wordchain':
          description = `➕ Thưởng trò chơi **Nối Từ**\nSố tiền: ${absAmount}${COIN_CONFIG.EMOJI_MIXX_COIN}`;
          break;

        case 'confession_approve': {
          let desc = `➕ Thưởng bài đăng Confession\nSố tiền: ${absAmount}${COIN_CONFIG.EMOJI_MIXX_COIN}`;
          if (transaction.description) {
            desc += `\n${transaction.description}`;
          }
          description = desc;
          break;
        }

        case 'shop_purchase': {
          const productInfo = transaction.description || 'Sản phẩm';
          description = `➖ ${productInfo}\nSố tiền: ${absAmount}${COIN_CONFIG.EMOJI_MIXX_COIN}`;
          break;
        }

        case 'giftcode':
          description = `➕ Nhận từ Giftcode\nSố tiền: ${absAmount}${COIN_CONFIG.EMOJI_MIXX_COIN}`;
          break;

        case 'baucua':
          // Xác định thắng hay thua dựa vào fromUserId/toUserId
          if (transaction.fromUserId === userId) {
            // Thua: mất tiền
            description = `➖ Phạt trò chơi Bầu Cua\nSố tiền: ${absAmount}${COIN_CONFIG.EMOJI_MIXX_COIN}`;
          } else {
            // Thắng: nhận tiền
            description = `➕ Thưởng trò chơi **Bầu Cua**\nSố tiền: ${absAmount}${COIN_CONFIG.EMOJI_MIXX_COIN}`;
          }
          break;

        case 'blackjack':
          // Xác định thắng hay thua dựa vào fromUserId/toUserId
          if (transaction.fromUserId === userId) {
            // Thua: mất tiền
            description = `➖ Phạt trò chơi **Xì Dách**\nSố tiền: ${absAmount}${COIN_CONFIG.EMOJI_MIXX_COIN}`;
          } else {
            // Thắng: nhận tiền
            description = `➕ Thưởng trò chơi **Xì Dách**\nSố tiền: ${absAmount}${COIN_CONFIG.EMOJI_MIXX_COIN}`;
          }
          break;

        case 'coinflip':
          // Xác định thắng hay thua dựa vào fromUserId/toUserId
          if (transaction.fromUserId === userId) {
            // Thua: mất tiền
            description = `➖ Phạt trò chơi **Tung Đồng Xu**\nSố tiền: ${absAmount}${COIN_CONFIG.EMOJI_MIXX_COIN}`;
          } else {
            // Thắng: nhận tiền
            description = `➕ Thưởng trò chơi **Tung Đồng Xu**\nSố tiền: ${absAmount}${COIN_CONFIG.EMOJI_MIXX_COIN}`;
          }
          break;

        default:
          description = `❓ Giao dịch không xác định\nSố tiền: ${absAmount}${COIN_CONFIG.EMOJI_MIXX_COIN}`;
          break;
      }
    }

    return {
      name: timestamp,
      value: description,
      inline: false
    };
  }

  /**
   * Create navigation buttons
   * @private
   */
  #createNavigationButtons(filter, targetUserId, currentPage, totalPages) {
    return new ActionRowBuilder().addComponents(
      new ButtonBuilder({
        customId: `coinlog_first_${filter}_${targetUserId}_${currentPage}`,
        label: '⏪ Đầu',
        style: ButtonStyle.Secondary,
        disabled: currentPage === 1
      }),
      new ButtonBuilder({
        customId: `coinlog_prev_${filter}_${targetUserId}_${currentPage}`,
        label: '⬅️ Trước',
        style: ButtonStyle.Secondary,
        disabled: currentPage === 1
      }),
      new ButtonBuilder({
        customId: `coinlog_next_${filter}_${targetUserId}_${currentPage}`,
        label: 'Tiếp ➡️',
        style: ButtonStyle.Secondary,
        disabled: currentPage >= totalPages
      }),
      new ButtonBuilder({
        customId: `coinlog_last_${filter}_${targetUserId}_${currentPage}`,
        label: 'Cuối ⏩',
        style: ButtonStyle.Secondary,
        disabled: currentPage >= totalPages
      })
    );
  }

  /**
   * Create filter buttons
   * @private
   */
  #createFilterButtons(currentFilter, targetUserId) {
    return new ActionRowBuilder().addComponents(
      new ButtonBuilder({
        customId: `coinlog_filter_all_${targetUserId}`,
        label: 'Tất cả',
        style: currentFilter === 'all' ? ButtonStyle.Primary : ButtonStyle.Secondary
      }),
      new ButtonBuilder({
        customId: `coinlog_filter_incoming_${targetUserId}`,
        label: 'Nhận vào',
        style: currentFilter === 'incoming' ? ButtonStyle.Primary : ButtonStyle.Secondary
      }),
      new ButtonBuilder({
        customId: `coinlog_filter_outgoing_${targetUserId}`,
        label: 'Chuyển đi',
        style: currentFilter === 'outgoing' ? ButtonStyle.Primary : ButtonStyle.Secondary
      })
    );
  }
}

export const coinHandler = new CoinHandler();
