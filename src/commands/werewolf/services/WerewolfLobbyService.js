import { assignRoles, getRoleInfo, formatRoleList } from '../../../database/data/werewolf.js';
import { werewolfGameService, werewolfChannelService, werewolfGameRepository } from './index.js';
import { WEREWOLF_CONFIG } from '../utils/config.js';
import { MESSAGES } from '../utils/messages.js';
import { logger } from '../../../utils/logger.js';

/**
 * WerewolfLobbyService - Lobby management and player coordination
 * Singleton pattern
 *
 * Responsibilities:
 * - Lobby creation and management
 * - Player join/leave validation and processing
 * - Role assignment for game start
 * - Lobby embed updates
 */
class WerewolfLobbyService {
  /**
   * Create lobby
   * @param {string} guildId - Discord guild ID
   * @param {string} channelId - Channel ID
   * @param {string} hostId - Host user ID
   * @returns {Promise<{success: boolean, data?: Object, error?: string}>}
   */
  async createLobby(guildId, channelId, hostId) {
    try {
      // Check if there's already an active game
      const existingGame = await werewolfGameRepository.findActiveByGuild(guildId);
      if (existingGame.success) {
        return { success: false, error: 'GAME_ALREADY_RUNNING' };
      }

      const gameData = {
        guildId,
        channelId,
        hostId,
        status: 'waiting',
        phase: 'lobby',
        players: [],
        settings: {
          discussionTime: WEREWOLF_CONFIG.DEFAULT_SETTINGS.discussionTime,
          votingTime: WEREWOLF_CONFIG.DEFAULT_SETTINGS.votingTime,
          nightActionTime: WEREWOLF_CONFIG.DEFAULT_SETTINGS.nightActionTime,
          wolvesDiscussionTime: WEREWOLF_CONFIG.DEFAULT_SETTINGS.wolvesDiscussionTime
        }
      };

      const result = await werewolfGameService.createGame(gameData);
      return result;
    } catch (error) {
      logger.error('[WerewolfLobbyService] Error creating lobby', error, {
        module: 'WerewolfLobbyService',
        function: 'createLobby',
        guildId,
        channelId,
        hostId
      });
      return { success: false, error: 'LOBBY_CREATION_FAILED' };
    }
  }

  /**
   * Join lobby
   * @param {string} gameId - Game ID
   * @param {string} userId - User ID
   * @param {string} username - Username
   * @param {string} displayName - Display name
   * @returns {Promise<{success: boolean, data?: Object, error?: string}>}
   */
  async joinLobby(gameId, userId, username, displayName) {
    try {
      // Get game data
      const gameResult = await werewolfGameRepository.findById(gameId);
      if (!gameResult.success) {
        return gameResult;
      }

      const game = gameResult.data;

      // Check if game is in waiting status
      if (game.status !== 'waiting') {
        return { success: false, error: 'GAME_NOT_WAITING' };
      }

      // Check if player already joined
      const alreadyJoined = game.players.some(p => p.userId === userId);
      if (alreadyJoined) {
        return { success: false, error: 'PLAYER_ALREADY_JOINED' };
      }

      // Check max players
      if (game.players.length >= WEREWOLF_CONFIG.MAX_PLAYERS) {
        return { success: false, error: 'LOBBY_FULL' };
      }

      // Add player
      const playerData = {
        userId,
        username,
        displayName,
        role: null,
        isAlive: true,
        isMuted: false,
        isMayor: false,
        voteCount: 1
      };

      const result = await werewolfGameService.addPlayer(gameId, playerData);
      return result;
    } catch (error) {
      logger.error('[WerewolfLobbyService] Error joining lobby', error, {
        module: 'WerewolfLobbyService',
        function: 'joinLobby',
        gameId,
        userId
      });
      return { success: false, error: 'JOIN_FAILED' };
    }
  }

  /**
   * Leave lobby
   * @param {string} gameId - Game ID
   * @param {string} userId - User ID
   * @returns {Promise<{success: boolean, data?: Object, error?: string}>}
   */
  async leaveLobby(gameId, userId) {
    try {
      // Get game data
      const gameResult = await werewolfGameRepository.findById(gameId);
      if (!gameResult.success) {
        return gameResult;
      }

      const game = gameResult.data;

      // Check if game is in waiting status
      if (game.status !== 'waiting') {
        return { success: false, error: 'GAME_NOT_WAITING' };
      }

      // Check if player is in lobby
      const playerIndex = game.players.findIndex(p => p.userId === userId);
      if (playerIndex === -1) {
        return { success: false, error: 'PLAYER_NOT_IN_LOBBY' };
      }

      // Remove player
      const result = await werewolfGameService.removePlayer(gameId, userId);
      return result;
    } catch (error) {
      logger.error('[WerewolfLobbyService] Error leaving lobby', error, {
        module: 'WerewolfLobbyService',
        function: 'leaveLobby',
        gameId,
        userId
      });
      return { success: false, error: 'LEAVE_FAILED' };
    }
  }

  /**
   * Cancel lobby
   * @param {string} gameId - Game ID
   * @param {string} userId - User ID (must be host)
   * @returns {Promise<{success: boolean, error?: string}>}
   */
  async cancelLobby(gameId, userId) {
    try {
      // Get game data
      const gameResult = await werewolfGameRepository.findById(gameId);
      if (!gameResult.success) {
        return gameResult;
      }

      const game = gameResult.data;

      // Check if user is host
      if (game.hostId !== userId) {
        return { success: false, error: 'NOT_HOST' };
      }

      // Check if game is in waiting status
      if (game.status !== 'waiting') {
        return { success: false, error: 'GAME_NOT_WAITING' };
      }

      // Cancel game
      const result = await werewolfGameService.cancelGame(gameId);
      return result;
    } catch (error) {
      logger.error('[WerewolfLobbyService] Error canceling lobby', error, {
        module: 'WerewolfLobbyService',
        function: 'cancelLobby',
        gameId,
        userId
      });
      return { success: false, error: 'CANCEL_FAILED' };
    }
  }

  /**
   * Start game from lobby
   * @param {string} gameId - Game ID
   * @param {string} userId - User ID (must be host)
   * @param {Client} client - Discord client
   * @returns {Promise<{success: boolean, data?: Object, error?: string}>}
   */
  async startGame(gameId, userId, client) {
    try {
      // Get game data
      const gameResult = await werewolfGameRepository.findById(gameId);
      if (!gameResult.success) {
        return gameResult;
      }

      const game = gameResult.data;

      // Check if user is host
      if (game.hostId !== userId) {
        return { success: false, error: 'NOT_HOST' };
      }

      // Check if game is in waiting status
      if (game.status !== 'waiting') {
        return { success: false, error: 'GAME_NOT_WAITING' };
      }

      // Check if can start
      const canStartResult = await werewolfGameService.canStartGame(gameId);
      if (!canStartResult.success) {
        return canStartResult;
      }

      if (!canStartResult.canStart) {
        return {
          success: false,
          error: 'CANNOT_START',
          reason: canStartResult.reason
        };
      }

      // Assign roles
      const playerCount = game.players.length;
      const roles = assignRoles(playerCount);

      // Start game
      const startResult = await werewolfGameService.startGame(gameId, roles);
      if (!startResult.success) {
        return startResult;
      }

      // Create channels
      const channelResult = await werewolfChannelService.createGameChannels(
        game.guildId,
        gameId,
        game.channelId,
        client
      );
      if (!channelResult.success) {
        // Rollback game start if channel creation fails
        await werewolfGameService.cancelGame(gameId);
        return channelResult;
      }

      // Send role DMs to all players
      await this.sendRoleDMs(gameId, client);

      // Wait for role DM delay
      await new Promise(resolve =>
        setTimeout(resolve, WEREWOLF_CONFIG.TIMING.START_GAME_ROLE_DM_DELAY)
      );

      // Send game start message to main channel
      const { createInfoEmbed } = await import('../../../utils/createEmbed.js');
      const { MESSAGES } = await import('../utils/messages.js');

      const mainChannel = await client.channels.fetch(game.channelId);
      await mainChannel.send({
        embeds: [
          createInfoEmbed({
            title: MESSAGES.LOBBY_HANDLERS.START.GAME_STARTED.title,
            description: MESSAGES.LOBBY_HANDLERS.START.GAME_STARTED.description,
            footer: { text: 'Hãy kiểm tra tin nhắn riêng để biết vai trò của mình!' }
          })
        ]
      });

      // Start night phase
      const { werewolfNightService } = await import('./index.js');
      await werewolfNightService.startNightPhase(gameId, client);

      return { success: true, data: startResult.data };
    } catch (error) {
      logger.error('[WerewolfLobbyService] Error starting game', error, {
        module: 'WerewolfLobbyService',
        function: 'startGame',
        gameId,
        userId
      });
      return { success: false, error: 'START_FAILED' };
    }
  }

  /**
   * Get lobby embed data
   * @param {string} gameId - Game ID
   * @returns {Promise<{success: boolean, data?: Object, error?: string}>}
   */
  async getLobbyEmbedData(gameId) {
    try {
      const gameResult = await werewolfGameRepository.findById(gameId);
      if (!gameResult.success) {
        return gameResult;
      }

      const game = gameResult.data;
      const playerCount = game.players.length;

      // Player list
      let playerList = MESSAGES.WWSTART.LOBBY.PLAYER_LIST_FIELD.NO_PLAYERS;
      if (playerCount > 0) {
        playerList = game.players.map(p => `<@${p.userId}>`).join('\n');
      }

      // Role list
      let roleList = MESSAGES.WWSTART.LOBBY.ROLES_FIELD.NOT_ENOUGH;
      if (
        playerCount >= WEREWOLF_CONFIG.MIN_PLAYERS &&
        playerCount <= WEREWOLF_CONFIG.MAX_PLAYERS
      ) {
        roleList = formatRoleList(playerCount);
      } else if (playerCount > WEREWOLF_CONFIG.MAX_PLAYERS) {
        roleList = MESSAGES.WWSTART.LOBBY.ROLES_FIELD.TOO_MANY;
      }

      const embedData = {
        title: MESSAGES.WWSTART.LOBBY.title,
        description: MESSAGES.WWSTART.LOBBY.description(game.hostId, playerCount),
        fields: [
          {
            name: MESSAGES.WWSTART.LOBBY.PLAYER_LIST_FIELD.NAME,
            value: playerList || MESSAGES.WWSTART.LOBBY.PLAYER_LIST_FIELD.EMPTY_VALUE,
            inline: false
          },
          {
            name: MESSAGES.WWSTART.LOBBY.ROLES_FIELD.NAME,
            value: roleList,
            inline: false
          },
          {
            name: MESSAGES.WWSTART.LOBBY.SETTINGS_FIELD.NAME,
            value: MESSAGES.WWSTART.LOBBY.SETTINGS_FIELD.VALUE(
              WEREWOLF_CONFIG.DEFAULT_SETTINGS.discussionTime,
              WEREWOLF_CONFIG.DEFAULT_SETTINGS.votingTime,
              WEREWOLF_CONFIG.DEFAULT_SETTINGS.nightActionTime,
              WEREWOLF_CONFIG.DEFAULT_SETTINGS.wolvesDiscussionTime
            ),
            inline: false
          }
        ],
        footer: {
          text: MESSAGES.WWSTART.LOBBY.FOOTER
        }
      };

      return { success: true, data: embedData };
    } catch (error) {
      logger.error('[WerewolfLobbyService] Error getting lobby embed data', error, {
        module: 'WerewolfLobbyService',
        function: 'getLobbyEmbedData',
        gameId
      });
      return { success: false, error: 'EMBED_DATA_FAILED' };
    }
  }

  /**
   * Send role DM to player
   * @param {Object} player - Player object
   * @param {Client} client - Discord client
   * @returns {Promise<{success: boolean, error?: string}>}
   */
  async sendRoleDM(player, client) {
    try {
      const user = await client.users.fetch(player.userId);
      const dmChannel = await user.createDM();

      const { MESSAGES } = await import('../utils/messages.js');
      const roleInfo = getRoleInfo(player.role);
      const embed = {
        title: MESSAGES.ROLE.DM_TITLE,
        description: MESSAGES.ROLE.DM_DESCRIPTION(roleInfo?.name, roleInfo?.description),
        footer: { text: MESSAGES.ROLE.DM_FOOTER }
      };

      await dmChannel.send({ embeds: [embed] });
      return { success: true };
    } catch (error) {
      logger.error(`[WerewolfLobbyService] Error sending role DM to ${player.userId}`, error, {
        module: 'WerewolfLobbyService',
        function: 'sendRoleDM',
        userId: player.userId
      });
      return { success: false, error: 'DM_SEND_FAILED' };
    }
  }

  /**
   * Send role DMs to all players
   * @param {string} gameId - Game ID
   * @param {Client} client - Discord client
   * @returns {Promise<{success: boolean, error?: string}>}
   */
  async sendRoleDMs(gameId, client) {
    try {
      const gameResult = await werewolfGameRepository.findById(gameId);
      if (!gameResult.success) {
        return gameResult;
      }

      const game = gameResult.data;
      const promises = game.players.map(player => this.sendRoleDM(player, client));

      await Promise.all(promises);
      return { success: true };
    } catch (error) {
      logger.error('[WerewolfLobbyService] Error sending role DMs', error, {
        module: 'WerewolfLobbyService',
        function: 'sendRoleDMs',
        gameId
      });
      return { success: false, error: 'DM_SEND_FAILED' };
    }
  }
}

export const werewolfLobbyService = new WerewolfLobbyService();
