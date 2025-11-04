import { EmbedBuilder, MessageFlags } from 'discord.js';
import {
  handleJoinButton,
  handleLeaveButton,
  handleStartButton,
  handleCancelButton,
} from '../commands/werewolf/utils/lobbyHandlers.js';
import {
  handleGuardAction,
  handleSeerAction,
  handleSleepWolfAction,
  handleWolvesAction,
  handleCurseWolfAction,
  handleWitchAction,
  handleHunterAction,
} from '../commands/werewolf/utils/nightActionHandlers.js';
import {
  handleDayVote,
  handleMayorVote,
  handleMayorDecision,
} from '../commands/werewolf/utils/dayActionHandlers.js';
import {
  handleRestartButton,
  handleCleanupButton,
} from '../commands/werewolf/utils/endGameHandlers.js';
import {
  handleSubmitButtons,
  handleConfessionModal,
} from '../commands/confession/utils/handleSubmitButtons.js';
import {
  handleApproveButton,
  handleRejectButton,
} from '../commands/confession/utils/handleApprovalButtons.js';
import { handleListInteractions } from '../commands/confession/utils/handleListInteractions.js';
import {
  handleCommentButton,
  handleCommentModal,
} from '../commands/confession/utils/handleCommentButton.js';
import {
  handleEditTitleButton,
  handleEditTitleModal,
} from '../commands/confession/utils/handleEditTitleButton.js';
import {
  handleEditContentButton,
  handleEditContentModal,
} from '../commands/confession/utils/handleEditContentButton.js';
import {
  handleDeleteConfirmButton,
  handleDeleteCancelButton,
} from '../commands/confession/utils/handleDeleteConfessionButton.js';
import { handleInfoButtons } from '../commands/confession/utils/handleInfoButtons.js';
import {
  handleReportButton,
  handleFeedbackButton,
} from '../commands/ticket/utils/handleTicketCreation.js';
import { handleListInteractions as handleTicketListInteractions } from '../commands/ticket/utils/handleListInteractions.js';
import { TICKET_TYPE } from '../config/ticket.js';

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
          const { execute } = await import('../commands/interactions/whsend.js');
          await execute(interaction);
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
          const { autocomplete } = await import('../commands/interactions/whsend.js');
          await autocomplete(interaction);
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
        if (customId.startsWith('cfs_modal_')) {
          await handleConfessionModal(interaction);
          return;
        }

        // Comment modal submissions
        if (customId.startsWith('cfs_comment_modal_')) {
          await handleCommentModal(interaction);
          return;
        }

        // Edit title modal submissions
        if (customId.startsWith('cfs_edit_title_modal_')) {
          await handleEditTitleModal(interaction);
          return;
        }

        // Edit content modal submissions (from cfsinfo)
        if (customId.startsWith('cfs_info_edit_content_modal_')) {
          await handleEditContentModal(interaction);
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
      // Submit buttons (show modal)
      if (customId.startsWith('cfs_submit_')) {
        await handleSubmitButtons(interaction);
        return;
      }

      // Approval buttons
      if (customId.startsWith('cfs_approve_')) {
        await handleApproveButton(interaction, client);
        return;
      }

      if (customId.startsWith('cfs_reject_')) {
        await handleRejectButton(interaction, client);
        return;
      }

      // List pagination/filter buttons
      if (
        customId.startsWith('cfs_list_') ||
        customId.startsWith('cfs_filter_')
      ) {
        await handleListInteractions(interaction);
        return;
      }

      // Comment button (show modal)
      if (customId.startsWith('cfs_comment_anonymous_')) {
        await handleCommentButton(interaction);
        return;
      }

      // Edit title button (show modal)
      if (customId.startsWith('cfs_edit_title_')) {
        await handleEditTitleButton(interaction);
        return;
      }

      // Edit content button (show modal) - từ approval channel hoặc cfsinfo
      if (customId.startsWith('cfs_edit_content_')) {
        await handleEditContentButton(interaction);
        return;
      }

      // ============================================
      // CFSINFO BUTTONS (from cfsinfo command)
      // ============================================
      // Delete confirmation buttons (xử lý trước handleInfoButtons)
      if (customId.startsWith('cfs_info_delete_confirm_')) {
        await handleDeleteConfirmButton(interaction);
        return;
      }

      if (customId.startsWith('cfs_info_delete_cancel_')) {
        await handleDeleteCancelButton(interaction);
        return;
      }

      // Handle buttons từ cfsinfo command (approve, reject, edit_title, edit_content, delete)
      if (customId.startsWith('cfs_info_')) {
        await handleInfoButtons(interaction, client);
        return;
      }

      // ============================================
      // TICKET BUTTONS
      // ============================================
      // Report submit button
      if (customId === 'ticket_report_submit') {
        await handleReportButton(interaction);
        return;
      }

      // Feedback submit button
      if (customId === 'ticket_feedback_submit') {
        await handleFeedbackButton(interaction);
        return;
      }

      // List pagination/filter buttons
      if (
        customId.startsWith('ticket_list_') ||
        customId.startsWith('ticket_filter_')
      ) {
        // Determine type from embed title
        const embedTitle = interaction.message.embeds[0]?.title || '';
        const ticketType = embedTitle.includes('BÁO CÁO')
          ? TICKET_TYPE.REPORT
          : TICKET_TYPE.FEEDBACK;
        await handleTicketListInteractions(interaction, ticketType);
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
            flags: MessageFlags.Ephemeral,
          })
          .catch(() => {});
      }
    }
  },
};
