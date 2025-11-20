import { werewolfVoteService } from '../services/index.js';
import { MessageFlags } from 'discord.js';
import { createErrorEmbed } from '../../../utils/createEmbed.js';
import { MESSAGES } from '../utils/messages.js';
import { logger } from '../../../utils/logger.js';

/**
 * DayActionHandler - Handle day-related interactions
 * Singleton pattern
 *
 * Responsibilities:
 * - Day voting buttons
 * - Mayor voting buttons
 * - Mayor decision buttons
 */
class DayActionHandler {
  /**
   * Handle day vote
   * @param {ButtonInteraction} interaction - Discord button interaction
   * @returns {Promise<boolean>} True if handled
   */
  async handleDayVote(interaction) {
    try {
      const [, , target, gameId] = interaction.customId.split('_');

      const userId = interaction.user.id;
      const targetUserId = target === 'skip' ? null : target;

      const result = await werewolfVoteService.handleDayVote(gameId, userId, targetUserId);

      if (!result.success) {
        await interaction.reply({
          embeds: [
            createErrorEmbed({
              title: MESSAGES.DAY_ACTION_HANDLERS.VOTE.INVALID_PHASE.title,
              description: MESSAGES.DAY_ACTION_HANDLERS.VOTE.INVALID_PHASE.description
            })
          ],
          flags: [MessageFlags.Ephemeral]
        });
        return true;
      }

      return true; // Don't disable buttons until voting ends
    } catch (error) {
      const gameId = interaction.customId?.split('_')[3];
      logger.error('[DayActionHandler] Error handling day vote', error, {
        module: 'DayActionHandler',
        function: 'handleDayVote',
        user: interaction.user?.id,
        gameId
      });
      return false;
    }
  }

  /**
   * Handle mayor vote
   * @param {ButtonInteraction} interaction - Discord button interaction
   * @returns {Promise<boolean>} True if handled
   */
  async handleMayorVote(interaction) {
    try {
      const [, , candidate, gameId] = interaction.customId.split('_');

      const userId = interaction.user.id;
      const candidateId = candidate;

      const result = await werewolfVoteService.handleMayorVote(gameId, userId, candidateId);

      if (!result.success) {
        await interaction.reply({
          embeds: [
            createErrorEmbed({
              title: MESSAGES.DAY_ACTION_HANDLERS.VOTE.INVALID_PHASE.title,
              description: MESSAGES.DAY_ACTION_HANDLERS.VOTE.INVALID_PHASE.description
            })
          ],
          flags: [MessageFlags.Ephemeral]
        });
        return true;
      }

      return true; // Don't disable buttons until voting ends
    } catch (error) {
      const gameId = interaction.customId?.split('_')[3];
      logger.error('[DayActionHandler] Error handling mayor vote', error, {
        module: 'DayActionHandler',
        function: 'handleMayorVote',
        user: interaction.user?.id,
        gameId
      });
      return false;
    }
  }

  /**
   * Handle mayor decision
   * @param {ButtonInteraction} interaction - Discord button interaction
   * @returns {Promise<boolean>} True if handled
   */
  async handleMayorDecision(interaction) {
    try {
      const [, , target, gameId] = interaction.customId.split('_');

      const targetUserId = target === 'skip' ? null : target;

      const result = await werewolfVoteService.executeMayorDecision(
        gameId,
        targetUserId,
        interaction.channel
      );

      if (!result.success) {
        await interaction.reply({
          embeds: [
            createErrorEmbed({
              title: MESSAGES.DAY_ACTION_HANDLERS.MAYOR_DECIDE.PLAYER_NOT_FOUND.title,
              description: MESSAGES.DAY_ACTION_HANDLERS.MAYOR_DECIDE.PLAYER_NOT_FOUND.description
            })
          ],
          flags: [MessageFlags.Ephemeral]
        });
        return true;
      }

      // Disable buttons
      await interaction.message.edit({ components: [] });

      return true;
    } catch (error) {
      const gameId = interaction.customId?.split('_')[3];
      logger.error('[DayActionHandler] Error handling mayor decision', error, {
        module: 'DayActionHandler',
        function: 'handleMayorDecision',
        user: interaction.user?.id,
        gameId
      });
      return false;
    }
  }
}

export const dayActionHandler = new DayActionHandler();
