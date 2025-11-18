import { werewolfActionService } from '../services/index.js';
import { MessageFlags } from 'discord.js';
import { createErrorEmbed } from '../../../utils/createEmbed.js';
import { MESSAGES } from '../utils/messages.js';
import { logger } from '../../../utils/logger.js';

/**
 * GuardHandler - Handle guard-related interactions
 * Singleton pattern
 *
 * Responsibilities:
 * - Guard protection action buttons
 */
class GuardHandler {
  /**
   * Handle guard action
   * @param {ButtonInteraction} interaction - Discord button interaction
   * @returns {Promise<boolean>} True if handled
   */
  async handleGuardAction(interaction) {
    try {
      const [, , target, gameId] = interaction.customId.split('_');

      const userId = interaction.user.id;
      const targetUserId = target === 'none' ? null : target;

      let result;
      if (targetUserId) {
        result = await werewolfActionService.executeGuardAction(
          gameId,
          userId,
          targetUserId,
          interaction.client
        );
      } else {
        result = await werewolfActionService.skipGuardAction(gameId, userId, interaction.client);
      }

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

      // Disable buttons
      await interaction.message.edit({ components: [] });

      return true;
    } catch (error) {
      const gameId = interaction.customId?.split('_')[3];
      logger.error('[GuardHandler] Error handling guard action', error, {
        module: 'GuardHandler',
        function: 'handleGuardAction',
        user: interaction.user?.id,
        gameId
      });
      return false;
    }
  }
}

export const guardHandler = new GuardHandler();
