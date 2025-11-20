import { werewolfWolfService } from '../services/index.js';
import { MessageFlags } from 'discord.js';
import { createErrorEmbed } from '../../../utils/createEmbed.js';
import { MESSAGES } from '../utils/messages.js';
import { logger } from '../../../utils/logger.js';

/**
 * CurseWolfHandler - Handle curse wolf-related interactions
 * Singleton pattern
 *
 * Responsibilities:
 * - Curse wolf curse action buttons
 */
class CurseWolfHandler {
  /**
   * Handle curse wolf action
   * @param {ButtonInteraction} interaction - Discord button interaction
   * @returns {Promise<boolean>} True if handled
   */
  async handleCurseWolfAction(interaction) {
    try {
      const [, , action, gameId] = interaction.customId.split('_');

      const userId = interaction.user.id;
      const useCurse = action === 'yes';

      const result = await werewolfWolfService.executeCurseWolfAction(
        gameId,
        userId,
        useCurse,
        interaction.client
      );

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
      logger.error('[CurseWolfHandler] Error handling curse wolf action', error, {
        module: 'CurseWolfHandler',
        function: 'handleCurseWolfAction',
        user: interaction.user?.id,
        gameId
      });
      return false;
    }
  }
}

export const curseWolfHandler = new CurseWolfHandler();
