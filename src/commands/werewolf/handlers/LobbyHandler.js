import { werewolfLobbyService, werewolfGameRepository } from '../services/index.js';
import { MessageFlags } from 'discord.js';
import {
  createErrorEmbed,
  createWarningEmbed,
  createSuccessEmbed,
  createInfoEmbed
} from '../../../utils/createEmbed.js';
import { MESSAGES } from '../utils/messages.js';
import { logger } from '../../../utils/logger.js';

/**
 * LobbyHandler - Handle lobby-related interactions
 * Singleton pattern
 *
 * Responsibilities:
 * - Join/Leave lobby buttons
 * - Start/Cancel game buttons
 * - Lobby embed updates
 */
class LobbyHandler {
  /**
   * Handle join button
   * @param {ButtonInteraction} interaction - Discord button interaction
   * @returns {Promise<boolean>} True if handled
   */
  async handleJoinButton(interaction) {
    try {
      const gameId = interaction.customId.split('_')[2];
      const userId = interaction.user.id;
      const username = interaction.user.username;
      const displayName = interaction.member.displayName;

      const result = await werewolfLobbyService.joinLobby(gameId, userId, username, displayName);

      if (!result.success) {
        let errorMessage = '';
        switch (result.error) {
          case 'GAME_NOT_WAITING':
            errorMessage = MESSAGES.LOBBY_HANDLERS.JOIN.GAME_NOT_AVAILABLE.description;
            break;
          case 'PLAYER_ALREADY_JOINED':
            errorMessage = MESSAGES.LOBBY_HANDLERS.JOIN.ALREADY_JOINED.description;
            break;
          case 'LOBBY_FULL':
            errorMessage = MESSAGES.LOBBY_HANDLERS.JOIN.ROOM_FULL.description(20); // WEREWOLF_CONFIG.MAX_PLAYERS
            break;
          default:
            errorMessage = MESSAGES.SYSTEM.ERROR.description;
        }

        if (!interaction.replied && !interaction.deferred) {
          await interaction.reply({
            embeds: [
              createErrorEmbed({
                title: MESSAGES.LOBBY_HANDLERS.JOIN.GAME_NOT_AVAILABLE.title,
                description: errorMessage
              })
            ],
            flags: [MessageFlags.Ephemeral]
          });
        }
        return true;
      }

      // Update lobby embed
      await this.updateLobbyEmbed(interaction, gameId);

      if (!interaction.replied && !interaction.deferred) {
        await interaction.reply({
          embeds: [
            createSuccessEmbed({
              title: MESSAGES.LOBBY_HANDLERS.JOIN.SUCCESS.title,
              description: MESSAGES.LOBBY_HANDLERS.JOIN.SUCCESS.description
            })
          ],
          flags: [MessageFlags.Ephemeral]
        });
      }

      return true;
    } catch (error) {
      const gameId = interaction.customId?.split('_')[2];
      logger.error('[LobbyHandler] Error handling join button', error, {
        module: 'LobbyHandler',
        function: 'handleJoinButton',
        user: interaction.user?.id,
        gameId
      });
      if (!interaction.replied && !interaction.deferred) {
        await interaction.reply({
          embeds: [
            createErrorEmbed({
              title: MESSAGES.LOBBY_HANDLERS.JOIN.ERROR.title,
              description: MESSAGES.LOBBY_HANDLERS.JOIN.ERROR.description
            })
          ],
          flags: [MessageFlags.Ephemeral]
        });
      }
      return true;
    }
  }

  /**
   * Handle leave button
   * @param {ButtonInteraction} interaction - Discord button interaction
   * @returns {Promise<boolean>} True if handled
   */
  async handleLeaveButton(interaction) {
    try {
      const gameId = interaction.customId.split('_')[2];
      const userId = interaction.user.id;

      const result = await werewolfLobbyService.leaveLobby(gameId, userId);

      if (!result.success) {
        let errorMessage = '';
        switch (result.error) {
          case 'GAME_NOT_WAITING':
            errorMessage = MESSAGES.LOBBY_HANDLERS.LEAVE.GAME_NOT_AVAILABLE.description;
            break;
          case 'PLAYER_NOT_IN_LOBBY':
            errorMessage = MESSAGES.LOBBY_HANDLERS.LEAVE.NOT_JOINED.description;
            break;
          default:
            errorMessage = MESSAGES.SYSTEM.ERROR.description;
        }

        if (!interaction.replied && !interaction.deferred) {
          await interaction.reply({
            embeds: [
              createErrorEmbed({
                title: MESSAGES.LOBBY_HANDLERS.LEAVE.GAME_NOT_AVAILABLE.title,
                description: errorMessage
              })
            ],
            flags: [MessageFlags.Ephemeral]
          });
        }
        return true;
      }

      // Update lobby embed
      await this.updateLobbyEmbed(interaction, gameId);

      if (!interaction.replied && !interaction.deferred) {
        await interaction.reply({
          embeds: [
            createSuccessEmbed({
              title: MESSAGES.LOBBY_HANDLERS.LEAVE.SUCCESS.title,
              description: MESSAGES.LOBBY_HANDLERS.LEAVE.SUCCESS.description
            })
          ],
          flags: [MessageFlags.Ephemeral]
        });
      }

      return true;
    } catch (error) {
      const gameId = interaction.customId?.split('_')[2];
      logger.error('[LobbyHandler] Error handling leave button', error, {
        module: 'LobbyHandler',
        function: 'handleLeaveButton',
        user: interaction.user?.id,
        gameId
      });
      if (!interaction.replied && !interaction.deferred) {
        await interaction.reply({
          embeds: [
            createErrorEmbed({
              title: MESSAGES.LOBBY_HANDLERS.LEAVE.ERROR.title,
              description: MESSAGES.LOBBY_HANDLERS.LEAVE.ERROR.description
            })
          ],
          flags: [MessageFlags.Ephemeral]
        });
      }
      return true;
    }
  }

  /**
   * Handle start button
   * @param {ButtonInteraction} interaction - Discord button interaction
   * @param {Client} client - Discord client
   * @returns {Promise<boolean>} True if handled
   */
  async handleStartButton(interaction, client) {
    try {
      const gameId = interaction.customId.split('_')[2];
      const userId = interaction.user.id;

      // Check if user is host
      const gameResult = await werewolfGameRepository.findById(gameId);
      if (!gameResult.success) {
        await interaction.reply({
          embeds: [
            createErrorEmbed({
              title: MESSAGES.PERMISSIONS.INVALID_PHASE.title,
              description: MESSAGES.PERMISSIONS.INVALID_PHASE.description
            })
          ],
          flags: [MessageFlags.Ephemeral]
        });
        return true;
      }

      if (gameResult.data.hostId !== userId) {
        await interaction.reply({
          embeds: [
            createErrorEmbed({
              title: MESSAGES.LOBBY_HANDLERS.START.ONLY_HOST.title,
              description: MESSAGES.LOBBY_HANDLERS.START.ONLY_HOST.description
            })
          ],
          flags: [MessageFlags.Ephemeral]
        });
        return true;
      }

      // Check player count
      const playerCount = gameResult.data.players.length;
      if (playerCount < 5) {
        // WEREWOLF_CONFIG.MIN_PLAYERS
        await interaction.reply({
          embeds: [
            createWarningEmbed({
              title: MESSAGES.LOBBY_HANDLERS.START.NOT_ENOUGH_PLAYERS.title,
              description: MESSAGES.LOBBY_HANDLERS.START.NOT_ENOUGH_PLAYERS.description(
                5,
                playerCount
              )
            })
          ],
          flags: [MessageFlags.Ephemeral]
        });
        return true;
      }

      if (playerCount > 20) {
        // WEREWOLF_CONFIG.MAX_PLAYERS
        await interaction.reply({
          embeds: [
            createWarningEmbed({
              title: MESSAGES.LOBBY_HANDLERS.START.TOO_MANY_PLAYERS.title,
              description: MESSAGES.LOBBY_HANDLERS.START.TOO_MANY_PLAYERS.description(
                20,
                playerCount
              )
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
            title: MESSAGES.LOBBY_HANDLERS.START.PREPARING.title,
            description: MESSAGES.LOBBY_HANDLERS.START.PREPARING.description
          })
        ]
      });

      // Start game
      const startResult = await werewolfLobbyService.startGame(gameId, userId, client);

      if (!startResult.success) {
        await interaction.editReply({
          embeds: [
            createErrorEmbed({
              title: MESSAGES.LOBBY_HANDLERS.START.ERROR.title,
              description: MESSAGES.LOBBY_HANDLERS.START.ERROR.description
            })
          ]
        });
        return true;
      }

      // Note: Success message and night start are now handled in WerewolfLobbyService.startGame

      // Disable lobby buttons
      await interaction.message.edit({ components: [] });

      return true;
    } catch (error) {
      const gameId = interaction.customId?.split('_')[2];
      logger.error('[LobbyHandler] Error handling start button', error, {
        module: 'LobbyHandler',
        function: 'handleStartButton',
        user: interaction.user?.id,
        gameId
      });

      if (!interaction.replied) {
        await interaction.reply({
          embeds: [
            createErrorEmbed({
              title: MESSAGES.LOBBY_HANDLERS.START.ERROR.title,
              description: MESSAGES.LOBBY_HANDLERS.START.ERROR.description
            })
          ],
          flags: [MessageFlags.Ephemeral]
        });
      }

      return true;
    }
  }

  /**
   * Handle cancel button
   * @param {ButtonInteraction} interaction - Discord button interaction
   * @returns {Promise<boolean>} True if handled
   */
  async handleCancelButton(interaction) {
    try {
      const gameId = interaction.customId.split('_')[2];
      const userId = interaction.user.id;

      // Check if user is host
      const gameResult = await werewolfGameRepository.findById(gameId);
      if (!gameResult.success) {
        await interaction.reply({
          embeds: [
            createErrorEmbed({
              title: MESSAGES.LOBBY_HANDLERS.CANCEL.GAME_NOT_AVAILABLE.title,
              description: MESSAGES.LOBBY_HANDLERS.CANCEL.GAME_NOT_AVAILABLE.description
            })
          ],
          flags: [MessageFlags.Ephemeral]
        });
        return true;
      }

      if (gameResult.data.hostId !== userId) {
        await interaction.reply({
          embeds: [
            createErrorEmbed({
              title: MESSAGES.LOBBY_HANDLERS.CANCEL.ONLY_HOST.title,
              description: MESSAGES.LOBBY_HANDLERS.CANCEL.ONLY_HOST.description
            })
          ],
          flags: [MessageFlags.Ephemeral]
        });
        return true;
      }

      if (gameResult.data.status !== 'waiting') {
        await interaction.reply({
          embeds: [
            createErrorEmbed({
              title: MESSAGES.LOBBY_HANDLERS.CANCEL.GAME_NOT_AVAILABLE.title,
              description: MESSAGES.LOBBY_HANDLERS.CANCEL.GAME_NOT_AVAILABLE.description
            })
          ],
          flags: [MessageFlags.Ephemeral]
        });
        return true;
      }

      // Cancel game
      const cancelResult = await werewolfLobbyService.cancelLobby(gameId, userId);

      if (!cancelResult.success) {
        await interaction.reply({
          embeds: [
            createErrorEmbed({
              title: MESSAGES.LOBBY_HANDLERS.CANCEL.ERROR.title,
              description: MESSAGES.LOBBY_HANDLERS.CANCEL.ERROR.description
            })
          ],
          flags: [MessageFlags.Ephemeral]
        });
        return true;
      }

      // Update message
      await interaction.message.edit({
        embeds: [
          createInfoEmbed({
            title: MESSAGES.LOBBY_HANDLERS.CANCEL.SUCCESS_EMBED_TITLE,
            description: MESSAGES.LOBBY_HANDLERS.CANCEL.SUCCESS_EMBED_DESC
          })
        ],
        components: []
      });

      await interaction.reply({
        embeds: [
          createSuccessEmbed({
            title: MESSAGES.LOBBY_HANDLERS.CANCEL.SUCCESS_REPLY.title,
            description: MESSAGES.LOBBY_HANDLERS.CANCEL.SUCCESS_REPLY.description
          })
        ],
        flags: [MessageFlags.Ephemeral]
      });

      return true;
    } catch (error) {
      const gameId = interaction.customId?.split('_')[2];
      logger.error('[LobbyHandler] Error handling cancel button', error, {
        module: 'LobbyHandler',
        function: 'handleCancelButton',
        user: interaction.user?.id,
        gameId
      });
      await interaction.reply({
        embeds: [
          createErrorEmbed({
            title: MESSAGES.LOBBY_HANDLERS.CANCEL.ERROR.title,
            description: MESSAGES.LOBBY_HANDLERS.CANCEL.ERROR.description
          })
        ],
        flags: [MessageFlags.Ephemeral]
      });
      return true;
    }
  }

  /**
   * Update lobby embed
   * @param {ButtonInteraction} interaction - Discord button interaction
   * @param {string} gameId - Game ID
   * @returns {Promise<void>}
   */
  async updateLobbyEmbed(interaction, gameId) {
    try {
      const embedResult = await werewolfLobbyService.getLobbyEmbedData(gameId);

      if (embedResult.success) {
        await interaction.message.edit({
          embeds: [createInfoEmbed(embedResult.data)]
        });
      }
    } catch (error) {
      logger.error('[LobbyHandler] Error updating lobby embed', error, {
        module: 'LobbyHandler',
        function: 'updateLobbyEmbed',
        gameId
      });
    }
  }
}

export const lobbyHandler = new LobbyHandler();
