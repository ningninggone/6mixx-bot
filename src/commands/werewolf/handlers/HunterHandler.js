import { werewolfVoteService } from '../services/index.js';
import { MessageFlags } from 'discord.js';
import { createErrorEmbed } from '../../../utils/createEmbed.js';
import { MESSAGES } from '../utils/messages.js';

/**
 * HunterHandler - Handle hunter-related interactions
 * Singleton pattern
 *
 * Responsibilities:
 * - Hunter shooting actions when dying
 */
class HunterHandler {
  /**
   * Handle hunter action
   * @param {ButtonInteraction} interaction - Discord button interaction
   * @returns {Promise<boolean>} True if handled
   */
  async handleHunterAction(interaction) {
    try {
      const [, , target, gameId] = interaction.customId.split('_');

      const userId = interaction.user.id;
      const targetUserId = target === 'none' ? null : target;

      const result = await werewolfVoteService.handleHunterShot(gameId, userId, targetUserId, interaction.client);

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
      console.error('[HunterHandler] Error handling hunter action:', error);
      return false;
    }
  }

  /**
   * Handle hunter death (called when hunter dies)
   * @param {string} hunterId - Hunter user ID
   * @param {string} gameId - Game ID
   * @param {Client} client - Discord client
   * @param {Channel} discussionChannel - Discussion channel
   * @returns {Promise<void>}
   */
  async handleHunterDeath(hunterId, gameId, client, discussionChannel) { // eslint-disable-line no-unused-vars
    try {
      // This is handled by the service when hunter dies
      // The handler just provides the interface for user interactions
      console.log(`[HunterHandler] Hunter ${hunterId} died in game ${gameId}`);
      // Note: client and discussionChannel parameters are for future use
    } catch (error) {
      console.error('[HunterHandler] Error handling hunter death:', error);
    }
  }
}

export const hunterHandler = new HunterHandler();
