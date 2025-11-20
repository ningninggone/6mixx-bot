import { werewolfActionService } from '../services/index.js';
import { MessageFlags } from 'discord.js';
import { createErrorEmbed } from '../../../utils/createEmbed.js';
import { MESSAGES } from '../utils/messages.js';
import { logger } from '../../../utils/logger.js';

/**
 * SeerHandler - Handle seer-related interactions
 * Singleton pattern
 *
 * Responsibilities:
 * - Seer investigation action buttons
 */
class SeerHandler {
  /**
   * Handle seer action
   * @param {ButtonInteraction} interaction - Discord button interaction
   * @returns {Promise<boolean>} True if handled
   */
  async handleSeerAction(interaction) {
    try {
      const [, , target, gameId] = interaction.customId.split('_');

      const userId = interaction.user.id;
      const targetUserId = target === 'none' ? null : target;

      let result;
      if (targetUserId) {
        result = await werewolfActionService.executeSeerAction(
          gameId,
          userId,
          targetUserId,
          interaction.client
        );
      } else {
        result = await werewolfActionService.skipSeerAction(gameId, userId, interaction.client);
      }

      if (!result.success) {
        await interaction.reply({
          embeds: [
            createErrorEmbed({
              title: MESSAGES.NIGHT_ACTION_HANDLERS.INVALID_PHASE.title,
              description: MESSAGES.NIGHT_ACTION_HANDLERS.INVALID_PHASE.description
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
      logger.error('[SeerHandler] Error handling seer action', error, {
        module: 'SeerHandler',
        function: 'handleSeerAction',
        user: interaction.user?.id,
        gameId
      });
      return false;
    }
  }
}

export const seerHandler = new SeerHandler();
