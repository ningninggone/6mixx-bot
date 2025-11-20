import { werewolfGameService, werewolfChannelService } from '../services/index.js';
import { MessageFlags } from 'discord.js';
import {
  createErrorEmbed,
  createSuccessEmbed,
  createInfoEmbed
} from '../../../utils/createEmbed.js';
import { hasAdministratorPermission } from '../../../utils/checkPermissions.js';
import { MESSAGES } from '../utils/messages.js';
import { logger } from '../../../utils/logger.js';

/**
 * EndGameHandler - Handle end-game interactions
 * Singleton pattern
 *
 * Responsibilities:
 * - Game restart buttons
 * - Game cleanup buttons
 */
class EndGameHandler {
  /**
   * Handle restart button
   * @param {ButtonInteraction} interaction - Discord button interaction
   * @param {Client} client - Discord client
   * @returns {Promise<boolean>} True if handled
   */
  async handleRestartButton(interaction, client) {
    try {
      const gameId = interaction.customId.split('_')[2];

      // Get game data
      const gameResult = await werewolfGameService.werewolfGameRepository.findById(gameId);
      if (!gameResult.success) {
        await interaction.reply({
          embeds: [
            createErrorEmbed({
              title: MESSAGES.END_GAME_HANDLERS.RESTART.INVALID_GAME.title,
              description: MESSAGES.END_GAME_HANDLERS.RESTART.INVALID_GAME.description
            })
          ],
          flags: [MessageFlags.Ephemeral]
        });
        return true;
      }

      const game = gameResult.data;

      // Check permissions (host or admin)
      const isHost = game.hostId === interaction.user.id;
      const isAdmin = hasAdministratorPermission(interaction.member);

      if (!isHost && !isAdmin) {
        await interaction.reply({
          embeds: [
            createErrorEmbed({
              title: MESSAGES.END_GAME_HANDLERS.RESTART.NO_PERMISSION.title,
              description: MESSAGES.END_GAME_HANDLERS.RESTART.NO_PERMISSION.description
            })
          ],
          flags: [MessageFlags.Ephemeral]
        });
        return true;
      }

      // Reply preparing
      await interaction.reply({
        embeds: [
          createInfoEmbed({
            title: MESSAGES.END_GAME_HANDLERS.RESTART.PREPARING.title,
            description: MESSAGES.END_GAME_HANDLERS.RESTART.PREPARING.description
          })
        ]
      });

      // Cleanup channels
      const cleanupResult = await werewolfChannelService.cleanupGameChannels(
        game.guildId,
        gameId,
        true, // archiveOnly
        client
      );

      if (cleanupResult.success) {
        logger.info('Đã archive threads của game Ma Sói', {
          module: 'EndGameHandler',
          function: 'handleRestartButton',
          gameId,
          user: interaction.user?.id
        });
      }

      // Create new lobby (this would need to be implemented in lobby service)
      // For now, just acknowledge
      await interaction.editReply({
        embeds: [
          createSuccessEmbed({
            title: MESSAGES.END_GAME_HANDLERS.RESTART.SUCCESS.title,
            description: MESSAGES.END_GAME_HANDLERS.RESTART.SUCCESS.description,
            footer: { text: MESSAGES.END_GAME_HANDLERS.RESTART.SUCCESS.FOOTER }
          })
        ]
      });

      return true;
    } catch (error) {
      logger.error('[EndGameHandler] Error handling restart button', error, {
        module: 'EndGameHandler',
        function: 'handleRestartButton',
        user: interaction.user?.id
      });

      if (!interaction.replied) {
        await interaction.reply({
          embeds: [
            createErrorEmbed({
              title: MESSAGES.END_GAME_HANDLERS.RESTART.ERROR.title,
              description: MESSAGES.END_GAME_HANDLERS.RESTART.ERROR.description
            })
          ],
          flags: [MessageFlags.Ephemeral]
        });
      }

      return true;
    }
  }

  /**
   * Handle cleanup button
   * @param {ButtonInteraction} interaction - Discord button interaction
   * @param {Client} client - Discord client
   * @returns {Promise<boolean>} True if handled
   */
  async handleCleanupButton(interaction, client) {
    try {
      const gameId = interaction.customId.split('_')[2];

      // Get game data
      const gameResult = await werewolfGameService.werewolfGameRepository.findById(gameId);
      if (!gameResult.success) {
        await interaction.reply({
          embeds: [
            createErrorEmbed({
              title: MESSAGES.END_GAME_HANDLERS.CLEANUP.INVALID_GAME.title,
              description: MESSAGES.END_GAME_HANDLERS.CLEANUP.INVALID_GAME.description
            })
          ],
          flags: [MessageFlags.Ephemeral]
        });
        return true;
      }

      const game = gameResult.data;

      // Check permissions (host or admin)
      const isHost = game.hostId === interaction.user.id;
      const isAdmin = hasAdministratorPermission(interaction.member);

      if (!isHost && !isAdmin) {
        await interaction.reply({
          embeds: [
            createErrorEmbed({
              title: MESSAGES.END_GAME_HANDLERS.CLEANUP.NO_PERMISSION.title,
              description: MESSAGES.END_GAME_HANDLERS.CLEANUP.NO_PERMISSION.description
            })
          ],
          flags: [MessageFlags.Ephemeral]
        });
        return true;
      }

      // Reply preparing
      await interaction.reply({
        embeds: [
          createInfoEmbed({
            title: MESSAGES.END_GAME_HANDLERS.CLEANUP.PREPARING.title,
            description: MESSAGES.END_GAME_HANDLERS.CLEANUP.PREPARING.description
          })
        ]
      });

      // Cleanup channels
      const cleanupResult = await werewolfChannelService.cleanupGameChannels(
        game.guildId,
        gameId,
        true, // archiveOnly
        client
      );

      if (cleanupResult.success) {
        logger.info('Đã archive threads của game Ma Sói', {
          module: 'EndGameHandler',
          function: 'handleCleanupButton',
          gameId,
          user: interaction.user?.id
        });
      }

      await interaction.editReply({
        embeds: [
          createSuccessEmbed({
            title: MESSAGES.END_GAME_HANDLERS.CLEANUP.SUCCESS.title,
            description: MESSAGES.END_GAME_HANDLERS.CLEANUP.SUCCESS.description,
            footer: { text: MESSAGES.END_GAME_HANDLERS.CLEANUP.SUCCESS.FOOTER }
          })
        ]
      });

      return true;
    } catch (error) {
      logger.error('[EndGameHandler] Error handling cleanup button', error, {
        module: 'EndGameHandler',
        function: 'handleCleanupButton',
        user: interaction.user?.id
      });

      if (!interaction.replied) {
        await interaction.reply({
          embeds: [
            createErrorEmbed({
              title: MESSAGES.END_GAME_HANDLERS.CLEANUP.ERROR.title,
              description: MESSAGES.END_GAME_HANDLERS.CLEANUP.ERROR.description
            })
          ],
          flags: [MessageFlags.Ephemeral]
        });
      }

      return true;
    }
  }
}

export const endGameHandler = new EndGameHandler();
