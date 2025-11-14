import { EmbedBuilder, MessageFlags } from 'discord.js';
import {
  handleJoinButton,
  handleLeaveButton,
  handleStartButton,
  handleCancelButton
} from '../commands/werewolf/utils/lobbyHandlers.js';
import {
  handleGuardAction,
  handleSeerAction,
  handleSleepWolfAction,
  handleWolvesAction,
  handleCurseWolfAction,
  handleWitchAction,
  handleHunterAction
} from '../commands/werewolf/utils/nightActionHandlers.js';
import {
  handleDayVote,
  handleMayorVote,
  handleMayorDecision
} from '../commands/werewolf/utils/dayActionHandlers.js';
import {
  handleRestartButton,
  handleCleanupButton
} from '../commands/werewolf/utils/endGameHandlers.js';
import { confessionHandler } from '../commands/confession/index.js';
import { ticketHandler, TICKET_TYPE } from '../commands/ticket/index.js';
import { handleCoinLeaderboardButtons } from '../commands/coin/utils/handleCoinLeaderboardButtons.js';
import { handleCoinLogButtons } from '../commands/coin/utils/handleCoinLogButtons.js';

/**
 * Event: interactionCreate
 * Xử lý tất cả button/select menu interactions
 */
export default {
  name: 'interactionCreate',

  async execute(interaction, client) {
    try {
      // ============================================
      // SLASH COMMAND INTERACTIONS
      // ============================================
      if (interaction.isChatInputCommand()) {
        const commandName = interaction.commandName;

        // Handle whsend slash command
        if (commandName === 'whsend') {
          const { whsendExecute } = await import('../commands/webhook/index.js');
          await whsendExecute(interaction);
          return;
        }

        // Unknown slash command
        console.warn(`⚠️ Unknown slash command: ${commandName}`);
        return;
      }

      // ============================================
      // AUTOCOMPLETE INTERACTIONS
      // ============================================
      if (interaction.isAutocomplete()) {
        const commandName = interaction.commandName;

        // Handle whsend autocomplete
        if (commandName === 'whsend') {
          const { whsendAutocomplete } = await import('../commands/webhook/index.js');
          await whsendAutocomplete(interaction);
          return;
        }

        return; // Ignore other autocomplete
      }

      // ============================================
      // MODAL SUBMISSIONS
      // ============================================
      if (interaction.isModalSubmit()) {
        const customId = interaction.customId;

        // Confession modal submissions
        if (customId.startsWith('cfs_')) {
          await confessionHandler.handleModalSubmit(interaction);
          return;
        }

        return; // Ignore other modals
      }

      // ============================================
      // BUTTON INTERACTIONS
      // ============================================
      if (!interaction.isButton()) return;

      const customId = interaction.customId;

      // ============================================
      // LOBBY BUTTONS (Join/Leave/Start/Cancel)
      // ============================================
      if (customId.startsWith('ww_join_')) {
        await handleJoinButton(interaction);
        return;
      }

      if (customId.startsWith('ww_leave_')) {
        await handleLeaveButton(interaction);
        return;
      }

      if (customId.startsWith('ww_start_')) {
        await handleStartButton(interaction, client);
        return;
      }

      if (customId.startsWith('ww_cancel_')) {
        await handleCancelButton(interaction);
        return;
      }

      // ============================================
      // NIGHT ACTION BUTTONS
      // ============================================
      if (customId.startsWith('ww_guard_')) {
        await handleGuardAction(interaction);
        return;
      }

      if (customId.startsWith('ww_seer_')) {
        await handleSeerAction(interaction);
        return;
      }

      if (customId.startsWith('ww_sleepwolf_')) {
        await handleSleepWolfAction(interaction);
        return;
      }

      if (customId.startsWith('ww_wolves_')) {
        await handleWolvesAction(interaction);
        return;
      }

      if (customId.startsWith('ww_cursewolf_')) {
        await handleCurseWolfAction(interaction);
        return;
      }

      if (customId.startsWith('ww_witch_')) {
        await handleWitchAction(interaction);
        return;
      }

      if (customId.startsWith('ww_hunter_')) {
        await handleHunterAction(interaction);
        return;
      }

      // ============================================
      // DAY ACTION BUTTONS (Voting)
      // ============================================
      if (customId.startsWith('ww_dayvote_')) {
        await handleDayVote(interaction);
        return;
      }

      if (customId.startsWith('ww_mayorvote_')) {
        await handleMayorVote(interaction);
        return;
      }

      if (customId.startsWith('ww_mayordecide_')) {
        await handleMayorDecision(interaction, client);
        return;
      }

      // ============================================
      // END GAME BUTTONS (Restart/Cleanup)
      // ============================================
      if (customId.startsWith('ww_restart_')) {
        await handleRestartButton(interaction, client);
        return;
      }

      if (customId.startsWith('ww_cleanup_')) {
        await handleCleanupButton(interaction, client);
        return;
      }

      // ============================================
      // CONFESSION BUTTONS
      // ============================================
      // All confession buttons routed through handler
      if (customId.startsWith('cfs_')) {
        await confessionHandler.handleButtonInteraction(interaction, client);
        return;
      }

      // ============================================
      // TICKET BUTTONS
      // ============================================
      // Report submit button
      if (customId === 'ticket_report_submit') {
        await ticketHandler.handleReportButton(interaction);
        return;
      }

      // Feedback submit button
      if (customId === 'ticket_feedback_submit') {
        await ticketHandler.handleFeedbackButton(interaction);
        return;
      }

      // ============================================
      // COIN LEADERBOARD BUTTONS
      // ============================================
      if (customId.startsWith('coinlb_')) {
        const handled = await handleCoinLeaderboardButtons(interaction);
        if (handled) return;
      }

      // ============================================
      // COIN LOG BUTTONS
      // ============================================
      if (customId.startsWith('coinlog_')) {
        const handled = await handleCoinLogButtons(interaction);
        if (handled) return;
      }

      // List pagination/filter buttons
      if (customId.startsWith('ticket_list_') || customId.startsWith('ticket_filter_')) {
        // Determine type from embed title
        const embedTitle = interaction.message.embeds[0]?.title || '';
        const ticketType = embedTitle.includes('Báo Cáo')
          ? TICKET_TYPE.REPORT
          : TICKET_TYPE.FEEDBACK;
        await ticketHandler.handleListInteraction(interaction, ticketType);
        return;
      }
    } catch (error) {
      console.error('❌ Lỗi interactionCreate event:', error);

      // Reply error nếu chưa reply
      if (!interaction.replied && !interaction.deferred) {
        const { EVENT_MESSAGES } = await import('../messages/events.js');
        const { EMBED_COLORS } = await import('../config/embeds.js');
        const errorEmbed = new EmbedBuilder()
          .setColor(EMBED_COLORS.ERROR)
          .setDescription(EVENT_MESSAGES.INTERACTION_CREATE.ERROR);

        await interaction
          .reply({
            embeds: [errorEmbed],
            flags: MessageFlags.Ephemeral
          })
          .catch(() => {});
      }
    }
  }
};
