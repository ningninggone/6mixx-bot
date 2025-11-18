import { werewolfGameRepository } from '../repositories/index.js';
import { checkWinCondition } from '../utils/helpers.js';
import { WEREWOLF_CONFIG } from '../utils/config.js';
import { logger } from '../../../utils/logger.js';

/**
 * WerewolfGameService - Core game logic and state management
 * Singleton pattern
 *
 * Responsibilities:
 * - Game state management
 * - Win condition checking
 * - Game initialization and cancellation
 * - Player state updates
 */
class WerewolfGameService {
  /**
   * Create new game
   * @param {Object} gameData - Game initialization data
   * @returns {Promise<{success: boolean, data?: Object, error?: string}>}
   */
  async createGame(gameData) {
    try {
      const result = await werewolfGameRepository.create(gameData);
      return result;
    } catch (error) {
      logger.error('[WerewolfGameService] Error creating game', error, {
        module: 'WerewolfGameService',
        function: 'createGame',
        guildId: gameData.guildId
      });
      return { success: false, error: 'GAME_CREATION_FAILED' };
    }
  }

  /**
   * Cancel game
   * @param {string} gameId - Game ID
   * @returns {Promise<{success: boolean, error?: string}>}
   */
  async cancelGame(gameId) {
    try {
      const result = await werewolfGameRepository.delete(gameId);
      return result;
    } catch (error) {
      logger.error('[WerewolfGameService] Error canceling game', error, {
        module: 'WerewolfGameService',
        function: 'cancelGame',
        gameId
      });
      return { success: false, error: 'GAME_CANCEL_FAILED' };
    }
  }

  /**
   * Check if game can be started
   * @param {string} gameId - Game ID
   * @returns {Promise<{success: boolean, canStart?: boolean, error?: string, reason?: string}>}
   */
  async canStartGame(gameId) {
    try {
      const gameResult = await werewolfGameRepository.findById(gameId);
      if (!gameResult.success) {
        return gameResult;
      }

      const game = gameResult.data;
      const playerCount = game.players.length;

      // Check minimum players
      if (playerCount < WEREWOLF_CONFIG.MIN_PLAYERS) {
        return {
          success: true,
          canStart: false,
          reason: `Cần tối thiểu ${WEREWOLF_CONFIG.MIN_PLAYERS} người chơi`
        };
      }

      // Check maximum players
      if (playerCount > WEREWOLF_CONFIG.MAX_PLAYERS) {
        return {
          success: true,
          canStart: false,
          reason: `Tối đa ${WEREWOLF_CONFIG.MAX_PLAYERS} người chơi`
        };
      }

      return { success: true, canStart: true };
    } catch (error) {
      logger.error('[WerewolfGameService] Error checking game start conditions', error, {
        module: 'WerewolfGameService',
        function: 'canStartGame',
        gameId
      });
      return { success: false, error: 'VALIDATION_FAILED' };
    }
  }

  /**
   * Start game
   * @param {string} gameId - Game ID
   * @param {Array} roles - Assigned roles
   * @returns {Promise<{success: boolean, data?: Object, error?: string}>}
   */
  async startGame(gameId, roles) {
    try {
      // Fetch current game data to get players
      const gameResult = await werewolfGameRepository.findById(gameId);
      if (!gameResult.success) {
        return gameResult;
      }

      const currentGame = gameResult.data;

      const updateData = {
        status: 'night',
        phase: 'night-1',
        dayNumber: 1,
        startedAt: new Date()
      };

      // Assign roles to players
      const players = [];
      for (let i = 0; i < roles.length; i++) {
        players.push({
          ...currentGame.players[i],
          role: roles[i]
        });
      }
      updateData.players = players;

      // Reset night actions
      updateData.currentNightActions = {
        guardProtected: null,
        guardLastProtected: null,
        guardVoted: false,
        seerChecked: null,
        seerVoted: false,
        sleepWolfMuted: null,
        sleepWolfLastMuted: null,
        sleepWolfVoted: false,
        wolvesTarget: null,
        wolvesVotes: new Map(),
        curseWolfUsed: false,
        curseWolfTarget: null,
        curseWolfVoted: false,
        witchSaveTarget: null,
        witchPoisonTarget: null,
        witchSaveVoted: false,
        witchPoisonVoted: false,
        hunterShot: null,
        hunterVoted: false
      };

      const result = await werewolfGameRepository.update(gameId, updateData);
      return result;
    } catch (error) {
      logger.error('[WerewolfGameService] Error starting game', error, {
        module: 'WerewolfGameService',
        function: 'startGame',
        gameId
      });
      return { success: false, error: 'GAME_START_FAILED' };
    }
  }

  /**
   * Check win condition
   * @param {string} gameId - Game ID
   * @returns {Promise<{success: boolean, winner?: string, error?: string}>}
   */
  async checkWinCondition(gameId) {
    try {
      const gameResult = await werewolfGameRepository.findById(gameId);
      if (!gameResult.success) {
        return gameResult;
      }

      const winner = checkWinCondition(gameResult.data);

      return {
        success: true,
        winner: winner
      };
    } catch (error) {
      logger.error('[WerewolfGameService] Error checking win condition', error, {
        module: 'WerewolfGameService',
        function: 'checkWinCondition',
        gameId
      });
      return { success: false, error: 'WIN_CHECK_FAILED' };
    }
  }

  /**
   * End game
   * @param {string} gameId - Game ID
   * @param {string} winner - Winner ('villagers' | 'werewolves')
   * @returns {Promise<{success: boolean, data?: Object, error?: string}>}
   */
  async endGame(gameId, winner) {
    try {
      const result = await werewolfGameRepository.endGame(gameId, winner);
      return result;
    } catch (error) {
      logger.error('[WerewolfGameService] Error ending game', error, {
        module: 'WerewolfGameService',
        function: 'endGame',
        gameId,
        winner
      });
      return { success: false, error: 'GAME_END_FAILED' };
    }
  }

  /**
   * Update game phase
   * @param {string} gameId - Game ID
   * @param {string} phase - New phase
   * @param {Object} additionalUpdates - Additional updates
   * @returns {Promise<{success: boolean, data?: Object, error?: string}>}
   */
  async updateGamePhase(gameId, phase, additionalUpdates = {}) {
    try {
      const updateData = {
        phase,
        ...additionalUpdates
      };

      const result = await werewolfGameRepository.update(gameId, updateData);
      return result;
    } catch (error) {
      logger.error('[WerewolfGameService] Error updating game phase', error, {
        module: 'WerewolfGameService',
        function: 'updateGamePhase',
        gameId,
        phase
      });
      return { success: false, error: 'PHASE_UPDATE_FAILED' };
    }
  }

  /**
   * Update game status
   * @param {string} gameId - Game ID
   * @param {string} status - New status
   * @param {Object} additionalUpdates - Additional updates
   * @returns {Promise<{success: boolean, data?: Object, error?: string}>}
   */
  async updateGameStatus(gameId, status, additionalUpdates = {}) {
    try {
      const updateData = {
        status,
        ...additionalUpdates
      };

      const result = await werewolfGameRepository.update(gameId, updateData);
      return result;
    } catch (error) {
      logger.error('[WerewolfGameService] Error updating game status', error, {
        module: 'WerewolfGameService',
        function: 'updateGameStatus',
        gameId,
        status
      });
      return { success: false, error: 'STATUS_UPDATE_FAILED' };
    }
  }

  /**
   * Add player to game
   * @param {string} gameId - Game ID
   * @param {Object} playerData - Player data
   * @returns {Promise<{success: boolean, data?: Object, error?: string}>}
   */
  async addPlayer(gameId, playerData) {
    try {
      const result = await werewolfGameRepository.addPlayer(gameId, playerData);
      return result;
    } catch (error) {
      logger.error('[WerewolfGameService] Error adding player', error, {
        module: 'WerewolfGameService',
        function: 'addPlayer',
        gameId,
        userId: playerData.userId
      });
      return { success: false, error: 'PLAYER_ADD_FAILED' };
    }
  }

  /**
   * Remove player from game
   * @param {string} gameId - Game ID
   * @param {string} userId - User ID
   * @returns {Promise<{success: boolean, data?: Object, error?: string}>}
   */
  async removePlayer(gameId, userId) {
    try {
      const result = await werewolfGameRepository.removePlayer(gameId, userId);
      return result;
    } catch (error) {
      logger.error('[WerewolfGameService] Error removing player', error, {
        module: 'WerewolfGameService',
        function: 'removePlayer',
        gameId,
        userId
      });
      return { success: false, error: 'PLAYER_REMOVE_FAILED' };
    }
  }

  /**
   * Update player state
   * @param {string} gameId - Game ID
   * @param {string} userId - User ID
   * @param {Object} playerUpdates - Player updates
   * @returns {Promise<{success: boolean, data?: Object, error?: string}>}
   */
  async updatePlayer(gameId, userId, playerUpdates) {
    try {
      const result = await werewolfGameRepository.updatePlayer(gameId, userId, playerUpdates);
      return result;
    } catch (error) {
      logger.error('[WerewolfGameService] Error updating player', error, {
        module: 'WerewolfGameService',
        function: 'updatePlayer',
        gameId,
        userId
      });
      return { success: false, error: 'PLAYER_UPDATE_FAILED' };
    }
  }

  /**
   * Kill player (set isAlive = false)
   * @param {string} gameId - Game ID
   * @param {string} userId - User ID
   * @returns {Promise<{success: boolean, data?: Object, error?: string}>}
   */
  async killPlayer(gameId, userId) {
    try {
      const playerUpdates = {
        isAlive: false
      };

      const result = await werewolfGameRepository.updatePlayer(gameId, userId, playerUpdates);
      return result;
    } catch (error) {
      logger.error('[WerewolfGameService] Error killing player', error, {
        module: 'WerewolfGameService',
        function: 'killPlayer',
        gameId,
        userId
      });
      return { success: false, error: 'PLAYER_KILL_FAILED' };
    }
  }

  /**
   * Mute player (set isMuted = true)
   * @param {string} gameId - Game ID
   * @param {string} userId - User ID
   * @returns {Promise<{success: boolean, data?: Object, error?: string}>}
   */
  async mutePlayer(gameId, userId) {
    try {
      const playerUpdates = {
        isMuted: true
      };

      const result = await werewolfGameRepository.updatePlayer(gameId, userId, playerUpdates);
      return result;
    } catch (error) {
      logger.error('[WerewolfGameService] Error muting player', error, {
        module: 'WerewolfGameService',
        function: 'mutePlayer',
        gameId,
        userId
      });
      return { success: false, error: 'PLAYER_MUTE_FAILED' };
    }
  }

  /**
   * Update night actions
   * @param {string} gameId - Game ID
   * @param {Object} nightActions - Night actions data
   * @returns {Promise<{success: boolean, data?: Object, error?: string}>}
   */
  async updateNightActions(gameId, nightActions) {
    try {
      const result = await werewolfGameRepository.updateNightActions(gameId, nightActions);
      return result;
    } catch (error) {
      logger.error('[WerewolfGameService] Error updating night actions', error, {
        module: 'WerewolfGameService',
        function: 'updateNightActions',
        gameId
      });
      return { success: false, error: 'NIGHT_ACTIONS_UPDATE_FAILED' };
    }
  }

  /**
   * Update day votes
   * @param {string} gameId - Game ID
   * @param {Map} dayVotes - Day votes map
   * @param {boolean} allVoted - Whether all players have voted
   * @returns {Promise<{success: boolean, data?: Object, error?: string}>}
   */
  async updateDayVotes(gameId, dayVotes, allVoted) {
    try {
      const result = await werewolfGameRepository.updateDayVotes(gameId, dayVotes, allVoted);
      return result;
    } catch (error) {
      logger.error('[WerewolfGameService] Error updating day votes', error, {
        module: 'WerewolfGameService',
        function: 'updateDayVotes',
        gameId
      });
      return { success: false, error: 'DAY_VOTES_UPDATE_FAILED' };
    }
  }

  /**
   * Update mayor votes
   * @param {string} gameId - Game ID
   * @param {Map} mayorVotes - Mayor votes map
   * @param {boolean} allVoted - Whether all players have voted
   * @returns {Promise<{success: boolean, data?: Object, error?: string}>}
   */
  async updateMayorVotes(gameId, mayorVotes, allVoted) {
    try {
      const result = await werewolfGameRepository.updateMayorVotes(gameId, mayorVotes, allVoted);
      return result;
    } catch (error) {
      logger.error('[WerewolfGameService] Error updating mayor votes', error, {
        module: 'WerewolfGameService',
        function: 'updateMayorVotes',
        gameId
      });
      return { success: false, error: 'MAYOR_VOTES_UPDATE_FAILED' };
    }
  }

  /**
   * Get alive players
   * @param {Object} game - Game object
   * @returns {Array} Array of alive players
   */
  getAlivePlayers(game) {
    return game.players.filter(p => p.isAlive);
  }

  /**
   * Get alive wolves
   * @param {Object} game - Game object
   * @returns {Array} Array of alive wolves
   */
  getAliveWolves(game) {
    return this.getAlivePlayers(game).filter(p =>
      [
        WEREWOLF_CONFIG.ROLES.WEREWOLF,
        WEREWOLF_CONFIG.ROLES.SLEEP_WOLF,
        WEREWOLF_CONFIG.ROLES.CURSE_WOLF
      ].includes(p.role)
    );
  }

  /**
   * Get alive villagers
   * @param {Object} game - Game object
   * @returns {Array} Array of alive villagers
   */
  getAliveVillagers(game) {
    return this.getAlivePlayers(game).filter(
      p =>
        ![
          WEREWOLF_CONFIG.ROLES.WEREWOLF,
          WEREWOLF_CONFIG.ROLES.SLEEP_WOLF,
          WEREWOLF_CONFIG.ROLES.CURSE_WOLF
        ].includes(p.role)
    );
  }

  /**
   * Check if user is alive player
   * @param {Object} game - Game object
   * @param {string} userId - User ID
   * @returns {boolean}
   */
  isAlivePlayer(game, userId) {
    return game.players.some(p => p.userId === userId && p.isAlive);
  }

  /**
   * Get player by user ID
   * @param {Object} game - Game object
   * @param {string} userId - User ID
   * @returns {Object|null} Player object or null
   */
  getPlayer(game, userId) {
    return game.players.find(p => p.userId === userId) || null;
  }
}

export const werewolfGameService = new WerewolfGameService();
