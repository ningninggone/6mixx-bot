import { werewolfWolfService } from '../services/index.js';
import { MessageFlags } from 'discord.js';
import { createErrorEmbed } from '../../../utils/createEmbed.js';
import { MESSAGES } from '../utils/messages.js';
import { logger } from '../../../utils/logger.js';

/**
 * WitchHandler - Handle witch-related interactions
 * Singleton pattern
 *
 * Responsibilities:
 * - Witch save potion buttons
 * - Witch poison potion buttons
 */
class WitchHandler {
  /**
   * Handle witch save action
   * @param {ButtonInteraction} interaction - Discord button interaction
   * @returns {Promise<boolean>} True if handled
   */
  async handleWitchSaveAction(interaction) {
    try {
      const [, , , action, gameId] = interaction.customId.split('_');

      const userId = interaction.user.id;
      const useSave = action === 'yes';

      const result = await werewolfWolfService.executeWitchSaveAction(
        gameId,
        userId,
        useSave,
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

      return true; // Don't disable buttons until poison action too
    } catch (error) {
      const gameId = interaction.customId?.split('_')[4];
      logger.error('[WitchHandler] Error handling witch save action', error, {
        module: 'WitchHandler',
        function: 'handleWitchSaveAction',
        user: interaction.user?.id,
        gameId
      });
      return false;
    }
  }

  /**
   * Handle witch poison action
   * @param {ButtonInteraction} interaction - Discord button interaction
   * @returns {Promise<boolean>} True if handled
   */
  async handleWitchPoisonAction(interaction) {
    try {
      const [, , , target, gameId] = interaction.customId.split('_');

      const userId = interaction.user.id;
      const targetUserId = target === 'none' ? null : target;

      const result = await werewolfWolfService.executeWitchPoisonAction(
        gameId,
        userId,
        targetUserId,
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
      const gameId = interaction.customId?.split('_')[4];
      logger.error('[WitchHandler] Error handling witch poison action', error, {
        module: 'WitchHandler',
        function: 'handleWitchPoisonAction',
        user: interaction.user?.id,
        gameId
      });
      return false;
    }
  }
}

export const witchHandler = new WitchHandler();
