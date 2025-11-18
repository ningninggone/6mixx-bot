import { werewolfWolfService } from '../services/index.js';
import { MessageFlags } from 'discord.js';
import { createErrorEmbed } from '../../../utils/createEmbed.js';
import { MESSAGES } from '../utils/messages.js';
import { logger } from '../../../utils/logger.js';

/**
 * WolvesHandler - Handle wolves-related interactions
 * Singleton pattern
 *
 * Responsibilities:
 * - Wolves voting action buttons
 */
class WolvesHandler {
  /**
   * Handle wolves action
   * @param {ButtonInteraction} interaction - Discord button interaction
   * @returns {Promise<boolean>} True if handled
   */
  async handleWolvesAction(interaction) {
    try {
      const [, , target, gameId] = interaction.customId.split('_');

      const userId = interaction.user.id;
      const targetUserId = target;

      const result = await werewolfWolfService.executeWolvesVote(
        gameId,
        userId,
        targetUserId,
        interaction.client
      );

      if (!result.success) {
        await interaction.reply({
          embeds: [
            createErrorEmbed({
              title: MESSAGES.NIGHT_ACTION_HANDLERS.INVALID_PHASE.TITLE,
              description: MESSAGES.NIGHT_ACTION_HANDLERS.INVALID_PHASE.DESCRIPTION
            })
          ],
          flags: [MessageFlags.Ephemeral]
        });
        return true;
      }

      return true; // Don't disable buttons until all wolves vote
    } catch (error) {
      const gameId = interaction.customId?.split('_')[3];
      logger.error('[WolvesHandler] Error handling wolves action', error, {
        module: 'WolvesHandler',
        function: 'handleWolvesAction',
        user: interaction.user?.id,
        gameId
      });
      return false;
    }
  }
}

export const wolvesHandler = new WolvesHandler();
