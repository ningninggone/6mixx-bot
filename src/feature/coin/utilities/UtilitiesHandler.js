/**
 * Coin Utilities Handler
 * Handles UI interactions for coin utilities
 *
 * IMPORTANT: This feature must remain completely independent and not use
 * any code, functions, or constants from src/commands/ directory.
 * All functionality must be self-contained within the feature.
 */

import { getUtilitiesErrorEmbed } from './messages.js';
import { createEmbed } from '../../../shared/utils/embed.js';
import { EMBED_COLOR } from '../../../shared/constants/colors.js';
import { logger } from '../../../shared/utils/logger.js';

// Note: Utilities feature currently has no complex UI interactions
// This handler is prepared for future enhancements if needed

class UtilitiesHandler {
  /**
   * Handle utility command executions
   * Currently utilities commands handle their own execution,
   * this handler is for future UI interactions if needed
   */

  constructor() {
    this.client = null;
  }

  /**
   * Initialize handler with client
   * @param {Client} client - Discord client
   */
  initialize(client) {
    this.client = client;
    logger.info('UtilitiesHandler initialized', {
      module: 'UtilitiesHandler'
    });
  }

  /**
   * Handle interaction
   * @param {Interaction} interaction - Discord interaction
   */
  async handleInteraction(interaction) {
    try {
      const customId = interaction.customId;

      // Handle leaderboard navigation buttons
      if (customId.startsWith('leaderboard_')) {
        await this.handleLeaderboardNavigation(interaction);
        return;
      }

      // Handle coinlog buttons
      if (customId.startsWith('coinlog_')) {
        await this.handleCoinlogInteraction(interaction);
        return;
      }

      // For other utilities interactions
      logger.info('Utilities interaction received (no handler implemented)', {
        interactionType: interaction.type,
        customId: interaction.customId,
        module: 'UtilitiesHandler',
        function: 'handleInteraction'
      });

      // Acknowledge unknown interactions
      if (!interaction.replied && !interaction.deferred) {
        await interaction.reply({
          embeds: [createEmbed({
            title: 'Chức năng chưa được triển khai',
            description: 'Tương tác này chưa được hỗ trợ.',
            color: EMBED_COLOR.ERROR
          })],
          flags: 64 // Ephemeral
        });
      }
    } catch (error) {
      logger.error('Error handling utilities interaction', error, {
        interactionType: interaction.type,
        customId: interaction.customId,
        module: 'UtilitiesHandler',
        function: 'handleInteraction'
      });

      if (!interaction.replied && !interaction.deferred) {
        await interaction.reply({
          embeds: [createEmbed(getUtilitiesErrorEmbed('UNKNOWN_ERROR'))],
          flags: 64 // Ephemeral
        });
      }
    }
  }

  /**
   * Handle leaderboard navigation button interactions
   * @param {Interaction} interaction - Button interaction
   */
  async handleLeaderboardNavigation(interaction) {
    try {
      // Only allow the original command user to use navigation buttons
      // Extract userId from message content or check against interaction user
      const message = interaction.message;
      if (!message || !message.embeds || message.embeds.length === 0) {
        // Silently ignore if we can't verify the user
        return;
      }

      // Parse customId: leaderboard_action_page_userId
      const customId = interaction.customId;
      const parts = customId.split('_');
      if (parts.length < 4) {
        throw new Error('Invalid leaderboard customId format');
      }

      const allowedUserId = parts[3];

      // Only allow the original command user to use navigation buttons
      if (interaction.user.id !== allowedUserId) {
        // Silently ignore if not the original user
        return;
      }

      const action = parts[1]; // first, prev, next, last
      const currentPage = parseInt(parts[2]);

      if (isNaN(currentPage)) {
        throw new Error('Invalid page number');
      }

      // Note: deferUpdate is handled in interactionCreate.js for some patterns
      // We assume it's already deferred or will be handled by Discord timeout

      // Import utilities service dynamically
      const { utilitiesService } = await import('./UtilitiesService.js');
      const { UTILITIES_CONFIG } = await import('./config.js');
      const { createLeaderboardEmbed, createLeaderboardNavigation } = await import('./messages.js');

      // Calculate new page
      let newPage = currentPage;

      // Get current leaderboard to know total pages
      const currentResult = await utilitiesService.getLeaderboard(currentPage, UTILITIES_CONFIG.LEADERBOARD_PAGE_SIZE || 10);

      if (!currentResult.success) {
        throw new Error('Failed to get current leaderboard data');
      }

      switch (action) {
        case 'first':
          newPage = 1;
          break;
        case 'prev':
          newPage = Math.max(1, currentPage - 1);
          break;
        case 'next':
          newPage = Math.min(currentResult.totalPages, currentPage + 1);
          break;
        case 'last':
          newPage = currentResult.totalPages;
          break;
        default:
          throw new Error(`Unknown action: ${action}`);
      }

      // Get new leaderboard data
      const result = await utilitiesService.getLeaderboard(newPage, UTILITIES_CONFIG.LEADERBOARD_PAGE_SIZE || 10);

      if (!result.success || result.users.length === 0) {
        // Fallback to empty state
        const embed = createEmbed({
          title: 'Bảng Xếp Hạng',
          description: 'Chưa có dữ liệu xếp hạng',
          color: UTILITIES_CONFIG.COLORS.WARNING
        });

        await interaction.editReply({
          embeds: [embed],
          components: []
        });
        return;
      }

      // Create embed using helper function
      const embed = createEmbed(createLeaderboardEmbed({
        users: result.users,
        currentPage: newPage,
        totalPages: result.totalPages
      }));

      // Create navigation components
      const components = await createLeaderboardNavigation(newPage, result.totalPages, interaction.user.id);

      // Update the message
      await interaction.editReply({
        embeds: [embed],
        components
      });

      logger.info('Leaderboard navigation handled', {
        userId: interaction.user.id,
        action,
        fromPage: currentPage,
        toPage: newPage,
        totalPages: result.totalPages,
        module: 'UtilitiesHandler',
        function: 'handleLeaderboardNavigation'
      });

    } catch (error) {
      logger.error('Error handling leaderboard navigation', error, {
        customId: interaction.customId,
        userId: interaction.user.id,
        module: 'UtilitiesHandler',
        function: 'handleLeaderboardNavigation'
      });

      // Don't send error responses for navigation failures - just log and continue
      // The deferUpdate prevents timeout, and users don't need to know about internal errors
      logger.error('Failed to handle leaderboard navigation', error, {
        customId: interaction.customId,
        userId: interaction.user.id,
        module: 'UtilitiesHandler',
        function: 'handleLeaderboardNavigation'
      });
    }
  }

  /**
   * Handle coinlog navigation and filter button interactions
   * @param {Interaction} interaction - Button interaction
   */
  async handleCoinlogInteraction(interaction) {
    try {
      const customId = interaction.customId;
      const parts = customId.split('_');

      if (parts.length < 4) {
        throw new Error('Invalid coinlog customId format');
      }

      const action = parts[1]; // first, prev, next, last, filter
      const targetUserId = parts[3]; // User ID whose log is being viewed

      // Only allow the original command user to use these buttons
      if (interaction.user.id !== targetUserId) {
        // Silently ignore if not the original user
        return;
      }

      // Defer update to prevent timeout
      await interaction.deferUpdate();

      const { utilitiesService } = await import('./UtilitiesService.js');
      const { createTransactionHistoryEmbed, createTransactionNavigation, createTransactionFilterButtons } = await import('./messages.js');

      let filter, currentPage;

      let actualPage = 1;
      let actualFilter = 'all';

      if (action === 'filter') {
        // Filter button: coinlog_filter_{type}_{targetUserId}
        const newFilter = parts[2];
        actualFilter = newFilter;
        actualPage = 1; // Reset to first page when changing filter
      } else {
        // Navigation button: coinlog_{action}_{filter}_{targetUserId}_{currentPage}
        actualFilter = parts[2];
        const currentPageFromButton = parseInt(parts[4]);

        // Get total pages for navigation calculation
        const pageCheckResult = await utilitiesService.getTransactionHistory(targetUserId, actualFilter, 1, 1);
        if (!pageCheckResult.success) {
          throw new Error('Failed to get transaction data');
        }

        const totalPages = pageCheckResult.totalPages;

        switch (action) {
          case 'first':
            actualPage = 1;
            break;
          case 'prev':
            actualPage = Math.max(1, currentPageFromButton - 1);
            break;
          case 'next':
            actualPage = Math.min(totalPages, currentPageFromButton + 1);
            break;
          case 'last':
            actualPage = totalPages;
            break;
          default:
            throw new Error(`Unknown action: ${action}`);
        }
      }

      // Now get the actual data with correct page and filter
      filter = actualFilter;
      currentPage = actualPage;

      // Get transaction data for the new page/filter
      const result = await utilitiesService.getTransactionHistory(targetUserId, filter, currentPage, 10);

      if (!result.success) {
        throw new Error('Failed to get transaction history');
      }

      // Get target user info from Discord
      let targetUsername = 'Unknown User';
      try {
        const targetUser = await interaction.guild.members.fetch(targetUserId);
        targetUsername = targetUser.user.username;
      } catch (error) {
        // Fallback: try to get from database
        try {
          const { User } = await import('../../../database/models/User.js');
          const dbUser = await User.findOne({ userId: targetUserId }).select('userId').lean();
          if (dbUser) {
            targetUsername = `User ${targetUserId}`;
          }
        } catch (dbError) {
          logger.warn('Could not fetch username for coinlog', { targetUserId, error: error.message, dbError: dbError.message });
        }
      }

      // Create embed
      const embed = createEmbed(createTransactionHistoryEmbed({
        username: targetUsername,
        transactions: result.transactions,
        filter,
        currentPage: result.currentPage,
        totalPages: result.totalPages,
        totalTransactions: result.totalTransactions,
        targetUserId: targetUserId
      }));

      // Create buttons
      const navRow = await createTransactionNavigation(filter, targetUserId, result.currentPage, result.totalPages);
      const filterRow = await createTransactionFilterButtons(filter, targetUserId);

      const components = [];
      if (navRow) components.push(navRow);
      components.push(filterRow);

      // Update the message
      await interaction.editReply({
        embeds: [embed],
        components
      });

      logger.info('Coinlog interaction handled', {
        action,
        filter,
        targetUserId,
        newPage: result.currentPage,
        totalPages: result.totalPages,
        userId: interaction.user.id,
        module: 'UtilitiesHandler',
        function: 'handleCoinlogInteraction'
      });

    } catch (error) {
      logger.error('Error handling coinlog interaction', error, {
        customId: interaction.customId,
        userId: interaction.user.id,
        module: 'UtilitiesHandler',
        function: 'handleCoinlogInteraction'
      });

      // Try to respond with error (silently ignore if already acknowledged)
      try {
        if (!interaction.replied && !interaction.deferred) {
          await interaction.reply({
            embeds: [createEmbed(getUtilitiesErrorEmbed('UNKNOWN_ERROR'))],
            flags: 64 // Ephemeral
          });
        } else {
          await interaction.editReply({
            embeds: [createEmbed(getUtilitiesErrorEmbed('UNKNOWN_ERROR'))],
            components: []
          });
        }
      } catch {
        // Silently ignore reply errors (interaction already acknowledged, expired, etc.)
      }
    }
  }
}

export const utilitiesHandler = new UtilitiesHandler();
