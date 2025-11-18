import {
  lobbyHandler,
  guardHandler,
  seerHandler,
  sleepWolfHandler,
  wolvesHandler,
  curseWolfHandler,
  witchHandler,
  hunterHandler,
  dayActionHandler,
  endGameHandler
} from './index.js';
import { logger } from '../../../utils/logger.js';

/**
 * WerewolfHandler - Route werewolf button interactions to specific handlers
 * Singleton pattern
 *
 * Responsibilities:
 * - Route interactions to appropriate specialized handlers
 */
class WerewolfHandler {
  /**
   * Handle button interactions
   * @param {ButtonInteraction} interaction - Discord button interaction
   * @param {Client} client - Discord client
   * @returns {Promise<boolean>} True if handled
   */
  async handleButtonInteraction(interaction, client) {
    const customId = interaction.customId;

    try {
      // ============================================
      // LOBBY BUTTONS (Join/Leave/Start/Cancel)
      // ============================================
      if (customId.startsWith('ww_join_')) {
        return await lobbyHandler.handleJoinButton(interaction);
      }

      if (customId.startsWith('ww_leave_')) {
        return await lobbyHandler.handleLeaveButton(interaction);
      }

      if (customId.startsWith('ww_start_')) {
        return await lobbyHandler.handleStartButton(interaction, client);
      }

      if (customId.startsWith('ww_cancel_')) {
        return await lobbyHandler.handleCancelButton(interaction);
      }

      // ============================================
      // NIGHT ACTION BUTTONS
      // ============================================
      if (customId.startsWith('ww_guard_')) {
        return await guardHandler.handleGuardAction(interaction);
      }

      if (customId.startsWith('ww_seer_')) {
        return await seerHandler.handleSeerAction(interaction);
      }

      if (customId.startsWith('ww_sleepwolf_')) {
        return await sleepWolfHandler.handleSleepWolfAction(interaction);
      }

      if (customId.startsWith('ww_wolves_')) {
        return await wolvesHandler.handleWolvesAction(interaction);
      }

      if (customId.startsWith('ww_cursewolf_')) {
        return await curseWolfHandler.handleCurseWolfAction(interaction);
      }

      // ============================================
      // WITCH BUTTONS
      // ============================================
      if (customId.startsWith('ww_witch_save_')) {
        return await witchHandler.handleWitchSaveAction(interaction);
      }

      if (customId.startsWith('ww_witch_poison_')) {
        return await witchHandler.handleWitchPoisonAction(interaction);
      }

      // ============================================
      // HUNTER BUTTONS
      // ============================================
      if (customId.startsWith('ww_hunter_')) {
        return await hunterHandler.handleHunterAction(interaction);
      }

      // ============================================
      // DAY ACTION BUTTONS (Voting)
      // ============================================
      if (customId.startsWith('ww_dayvote_')) {
        return await dayActionHandler.handleDayVote(interaction);
      }

      if (customId.startsWith('ww_mayorvote_')) {
        return await dayActionHandler.handleMayorVote(interaction);
      }

      if (customId.startsWith('ww_mayordecide_')) {
        return await dayActionHandler.handleMayorDecision(interaction);
      }

      // ============================================
      // END GAME BUTTONS (Restart/Cleanup)
      // ============================================
      if (customId.startsWith('ww_restart_')) {
        return await endGameHandler.handleRestartButton(interaction, client);
      }

      if (customId.startsWith('ww_cleanup_')) {
        return await endGameHandler.handleCleanupButton(interaction, client);
      }

      return false; // Not handled
    } catch (error) {
      logger.error('[WerewolfHandler] Error routing button interaction', error, {
        module: 'WerewolfHandler',
        function: 'handleButtonInteraction',
        user: interaction.user?.id,
        customId: interaction.customId
      });
      return false;
    }
  }
}

export const werewolfHandler = new WerewolfHandler();
