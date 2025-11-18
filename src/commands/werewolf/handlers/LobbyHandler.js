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
            errorMessage = MESSAGES.LOBBY_HANDLERS.JOIN.GAME_NOT_AVAILABLE.DESCRIPTION;
            break;
          case 'PLAYER_ALREADY_JOINED':
            errorMessage = MESSAGES.LOBBY_HANDLERS.JOIN.ALREADY_JOINED.DESCRIPTION;
            break;
          case 'LOBBY_FULL':
            errorMessage = MESSAGES.LOBBY_HANDLERS.JOIN.ROOM_FULL.DESCRIPTION(20); // WEREWOLF_CONFIG.MAX_PLAYERS
            break;
          default:
            errorMessage = MESSAGES.SYSTEM.ERROR.DESCRIPTION;
        }

        if (!interaction.replied && !interaction.deferred) {
          await interaction.reply({
            embeds: [
              createErrorEmbed({
                title: MESSAGES.LOBBY_HANDLERS.JOIN.GAME_NOT_AVAILABLE.TITLE,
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
              title: MESSAGES.LOBBY_HANDLERS.JOIN.SUCCESS.TITLE,
              description: MESSAGES.LOBBY_HANDLERS.JOIN.SUCCESS.DESCRIPTION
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
              title: MESSAGES.LOBBY_HANDLERS.JOIN.ERROR.TITLE,
              description: MESSAGES.LOBBY_HANDLERS.JOIN.ERROR.DESCRIPTION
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
            errorMessage = MESSAGES.LOBBY_HANDLERS.LEAVE.GAME_NOT_AVAILABLE.DESCRIPTION;
            break;
          case 'PLAYER_NOT_IN_LOBBY':
            errorMessage = MESSAGES.LOBBY_HANDLERS.LEAVE.NOT_JOINED.DESCRIPTION;
            break;
          default:
            errorMessage = MESSAGES.SYSTEM.ERROR.DESCRIPTION;
        }

        if (!interaction.replied && !interaction.deferred) {
          await interaction.reply({
            embeds: [
              createErrorEmbed({
                title: MESSAGES.LOBBY_HANDLERS.LEAVE.GAME_NOT_AVAILABLE.TITLE,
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
              title: MESSAGES.LOBBY_HANDLERS.LEAVE.SUCCESS.TITLE,
              description: MESSAGES.LOBBY_HANDLERS.LEAVE.SUCCESS.DESCRIPTION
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
              title: MESSAGES.LOBBY_HANDLERS.LEAVE.ERROR.TITLE,
              description: MESSAGES.LOBBY_HANDLERS.LEAVE.ERROR.DESCRIPTION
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
              title: MESSAGES.PERMISSIONS.INVALID_PHASE.TITLE,
              description: MESSAGES.PERMISSIONS.INVALID_PHASE.DESCRIPTION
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
              title: MESSAGES.LOBBY_HANDLERS.START.ONLY_HOST.TITLE,
              description: MESSAGES.LOBBY_HANDLERS.START.ONLY_HOST.DESCRIPTION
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
              title: MESSAGES.LOBBY_HANDLERS.START.NOT_ENOUGH_PLAYERS.TITLE,
              description: MESSAGES.LOBBY_HANDLERS.START.NOT_ENOUGH_PLAYERS.DESCRIPTION(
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
              title: MESSAGES.LOBBY_HANDLERS.START.TOO_MANY_PLAYERS.TITLE,
              description: MESSAGES.LOBBY_HANDLERS.START.TOO_MANY_PLAYERS.DESCRIPTION(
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
            title: MESSAGES.LOBBY_HANDLERS.START.PREPARING.TITLE,
            description: MESSAGES.LOBBY_HANDLERS.START.PREPARING.DESCRIPTION
          })
        ]
      });

      // Start game
      const startResult = await werewolfLobbyService.startGame(gameId, userId, client);

      if (!startResult.success) {
        await interaction.editReply({
          embeds: [
            createErrorEmbed({
              title: MESSAGES.LOBBY_HANDLERS.START.ERROR.TITLE,
              description: MESSAGES.LOBBY_HANDLERS.START.ERROR.DESCRIPTION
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
              title: MESSAGES.LOBBY_HANDLERS.START.ERROR.TITLE,
              description: MESSAGES.LOBBY_HANDLERS.START.ERROR.DESCRIPTION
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
              title: MESSAGES.LOBBY_HANDLERS.CANCEL.GAME_NOT_AVAILABLE.TITLE,
              description: MESSAGES.LOBBY_HANDLERS.CANCEL.GAME_NOT_AVAILABLE.DESCRIPTION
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
              title: MESSAGES.LOBBY_HANDLERS.CANCEL.ONLY_HOST.TITLE,
              description: MESSAGES.LOBBY_HANDLERS.CANCEL.ONLY_HOST.DESCRIPTION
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
              title: MESSAGES.LOBBY_HANDLERS.CANCEL.GAME_NOT_AVAILABLE.TITLE,
              description: MESSAGES.LOBBY_HANDLERS.CANCEL.GAME_NOT_AVAILABLE.DESCRIPTION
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
              title: MESSAGES.LOBBY_HANDLERS.CANCEL.ERROR.TITLE,
              description: MESSAGES.LOBBY_HANDLERS.CANCEL.ERROR.DESCRIPTION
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
            title: MESSAGES.LOBBY_HANDLERS.CANCEL.SUCCESS_REPLY.TITLE,
            description: MESSAGES.LOBBY_HANDLERS.CANCEL.SUCCESS_REPLY.DESCRIPTION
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
            title: MESSAGES.LOBBY_HANDLERS.CANCEL.ERROR.TITLE,
            description: MESSAGES.LOBBY_HANDLERS.CANCEL.ERROR.DESCRIPTION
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
