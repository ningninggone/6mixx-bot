import { werewolfWolfService } from '../services/index.js';
import { MessageFlags } from 'discord.js';
import { createErrorEmbed } from '../../../utils/createEmbed.js';
import { MESSAGES } from '../utils/messages.js';
import { logger } from '../../../utils/logger.js';

/**
 * SleepWolfHandler - Handle sleep wolf-related interactions
 * Singleton pattern
 *
 * Responsibilities:
 * - Sleep wolf mute action buttons
 */
class SleepWolfHandler {
  /**
   * Handle sleep wolf action
   * @param {ButtonInteraction} interaction - Discord button interaction
   * @returns {Promise<boolean>} True if handled
   */
  async handleSleepWolfAction(interaction) {
    try {
      const [, , target, gameId] = interaction.customId.split('_');

      const userId = interaction.user.id;
      const targetUserId = target === 'none' ? null : target;

      let result;
      if (targetUserId) {
        result = await werewolfWolfService.executeSleepWolfAction(
          gameId,
          userId,
          targetUserId,
          interaction.client
        );
      } else {
        result = await werewolfWolfService.skipSleepWolfAction(gameId, userId, interaction.client);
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
      logger.error('[SleepWolfHandler] Error handling sleep wolf action', error, {
        module: 'SleepWolfHandler',
        function: 'handleSleepWolfAction',
        user: interaction.user?.id,
        gameId
      });
      return false;
    }
  }
}

export const sleepWolfHandler = new SleepWolfHandler();
