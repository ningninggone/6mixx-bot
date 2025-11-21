import { ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js';
import {
  createSuccessEmbed,
  createWarningEmbed,
  createInfoEmbed
} from '../../../utils/createEmbed.js';
import { leaderboardService, transactionService, userRepository } from '../repositories/index.js';
import { COIN_MESSAGES } from '../utils/messages.js';
import { COIN_CONFIG } from '../utils/config.js';
import { formatDate, formatTransactionDescription } from '../utils/helpers.js';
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
      if (parts.length < 3 || parts[0] !== 'coinlb') return false;

      // Handle different button types
      if (parts[1] === 'type') {
        // Type switch: coinlb_type_vip_1 or coinlb_type_coins_1
        const newType = parts[2]; // 'vip' or 'coins'
        const currentPage = parseInt(parts[3]);

        return await this.handleLeaderboardTypeSwitch(interaction, newType, currentPage);
      } else {
        // Navigation: coinlb_first_vip_1 or coinlb_next_coins_2
        const action = parts[1]; // 'first', 'prev', 'next', 'last'
        const type = parts[2]; // 'vip' or 'coins'
        const currentPage = parseInt(parts[3]);

        return await this.handleLeaderboardNavigation(interaction, action, type, currentPage);
      }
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
   * Handle leaderboard type switching (VIP ↔ Coins)
   */
  async handleLeaderboardTypeSwitch(interaction, newType, page) {
    try {
      // Get leaderboard data for new type
      const result = newType === 'vip'
        ? await leaderboardService.getVipLeaderboard(page, COIN_CONFIG.LEADERBOARD_PAGE_SIZE)
        : await leaderboardService.getLeaderboard(page, COIN_CONFIG.LEADERBOARD_PAGE_SIZE);

      if (!result.success || result.data.users.length === 0) {
        const embed = createWarningEmbed({
          title: newType === 'vip' ? '🏆 Bảng Xếp Hạng VIP' : COIN_MESSAGES.INFO.LEADERBOARD_TITLE,
          description: newType === 'vip' ? 'Chưa có người dùng VIP nào' : COIN_MESSAGES.INFO.LEADERBOARD_NO_USERS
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

        if (newType === 'vip') {
          description += `**#${user.rank}** ${displayName} — **VIP ${user.vipLevel}** (${user.coins.toLocaleString()} ${COIN_CONFIG.EMOJI_MIXX_COIN})\n`;
        } else {
          description += `**#${user.rank}** ${displayName} — **${user.coins.toLocaleString()}** ${COIN_CONFIG.EMOJI_MIXX_COIN}\n`;
        }
      }

      // Create embed
      const title = newType === 'vip' ? '🏆 Bảng Xếp Hạng VIP' : COIN_MESSAGES.INFO.LEADERBOARD_TITLE;
      const embed = createSuccessEmbed({
        title: title,
        description: description.trim(),
        footer: { text: `Trang ${page}/${result.data.totalPages}` }
      });

      // Create components
      let components = [];

      // Navigation buttons nếu có nhiều trang
      if (result.data.totalPages > 1) {
        const navRow = new ActionRowBuilder().addComponents(
          new ButtonBuilder({
            customId: `coinlb_first_${newType}_${page}`,
            label: '⏪ Đầu',
            style: ButtonStyle.Secondary,
            disabled: page === 1
          }),
          new ButtonBuilder({
            customId: `coinlb_prev_${newType}_${page}`,
            label: '⬅️ Trước',
            style: ButtonStyle.Secondary,
            disabled: page === 1
          }),
          new ButtonBuilder({
            customId: `coinlb_next_${newType}_${page}`,
            label: 'Tiếp ➡️',
            style: ButtonStyle.Secondary,
            disabled: page >= result.data.totalPages
          }),
          new ButtonBuilder({
            customId: `coinlb_last_${newType}_${page}`,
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
          style: newType === 'vip' ? ButtonStyle.Primary : ButtonStyle.Secondary
        }),
        new ButtonBuilder({
          customId: `coinlb_type_coins_${page}`,
          label: '💰 MixxCoin',
          style: newType === 'coins' ? ButtonStyle.Primary : ButtonStyle.Secondary
        })
      );
      components.push(typeRow);

      await interaction.update({
        embeds: [embed],
        components: components
      });

      return true;
    } catch (error) {
      logger.error('[CoinHandler] Error handling leaderboard type switch', error, {
        module: 'CoinHandler',
        function: 'handleLeaderboardTypeSwitch',
        user: interaction.user?.id
      });
      return false;
    }
  }

  /**
   * Handle leaderboard navigation (first, prev, next, last)
   */
  async handleLeaderboardNavigation(interaction, action, type, currentPage) {
    try {
      // Calculate new page
      let newPage = currentPage;
      if (action === 'first') {
        newPage = 1;
      } else if (action === 'prev') {
        newPage = Math.max(1, currentPage - 1);
      } else if (action === 'next') {
        newPage = currentPage + 1;
      } else if (action === 'last') {
        const totalPages = type === 'vip'
          ? await this.getVipTotalPages(COIN_CONFIG.LEADERBOARD_PAGE_SIZE)
          : await leaderboardService.getTotalPages(COIN_CONFIG.LEADERBOARD_PAGE_SIZE);
        newPage = totalPages;
      }

      // Get new leaderboard data
      const result = type === 'vip'
        ? await leaderboardService.getVipLeaderboard(newPage, COIN_CONFIG.LEADERBOARD_PAGE_SIZE)
        : await leaderboardService.getLeaderboard(newPage, COIN_CONFIG.LEADERBOARD_PAGE_SIZE);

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

    const description = formatTransactionDescription(transaction, userId);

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

  /**
   * Get total pages for VIP leaderboard
   */
  async getVipTotalPages(limit = COIN_CONFIG.LEADERBOARD_PAGE_SIZE) {
    try {
      const result = await userRepository.getVipLeaderboard(1, limit);
      return Math.min(result.totalPages, COIN_CONFIG.MAX_LEADERBOARD_PAGES);
    } catch (error) {
      logger.error('[CoinHandler] Error getting VIP total pages', error, {
        module: 'CoinHandler',
        function: 'getVipTotalPages'
      });
      return 1;
    }
  }
}

export const coinHandler = new CoinHandler();
