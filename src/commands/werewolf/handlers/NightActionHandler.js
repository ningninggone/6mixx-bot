import { werewolfActionService, werewolfWolfService } from '../services/index.js';
import { MessageFlags } from 'discord.js';
import { createErrorEmbed } from '../../../utils/createEmbed.js';
import { MESSAGES } from '../utils/messages.js';

/**
 * NightActionHandler - Handle night action interactions
 * Singleton pattern
 *
 * Responsibilities:
 * - Guard action buttons
 * - Seer action buttons
 * - Sleep wolf action buttons
 * - Wolves voting buttons
 * - Curse wolf action buttons
 */
class NightActionHandler {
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
      console.error('[NightActionHandler] Error handling guard action:', error);
      return false;
    }
  }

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
      console.error('[NightActionHandler] Error handling seer action:', error);
      return false;
    }
  }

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
      console.error('[NightActionHandler] Error handling sleep wolf action:', error);
      return false;
    }
  }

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
      console.error('[NightActionHandler] Error handling wolves action:', error);
      return false;
    }
  }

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
      console.error('[NightActionHandler] Error handling curse wolf action:', error);
      return false;
    }
  }
}

export const nightActionHandler = new NightActionHandler();
