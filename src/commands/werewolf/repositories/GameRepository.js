/**
 * GameRepository - Data access layer for Werewolf games
 * Singleton pattern
 */

import { WerewolfGame } from '../../../database/models/WerewolfGame.js';
import { ERROR_CODES, STATUSES } from '../utils/constants.js';

class GameRepository {
  /**
   * Find an active game (waiting, starting, night, day, voting)
   * @param {string} guildId - Guild ID (optional)
   * @returns {Promise<{ success: boolean, data?: Object, error?: string }>}
   */
  async findActiveGame(guildId = null) {
    try {
      const query = {
        status: {
          $in: [STATUSES.WAITING, STATUSES.STARTING, STATUSES.NIGHT, STATUSES.DAY, STATUSES.VOTING]
        }
      };

      if (guildId) {
        query.guildId = guildId;
      }

      const game = await WerewolfGame.findOne(query);
      return { success: true, data: game };
    } catch (error) {
      console.error('[Werewolf/GameRepository] Error finding active game:', error);
      return { success: false, error: ERROR_CODES.SYSTEM_ERROR };
    }
  }

  /**
   * Create a new game
   * @param {Object} gameData - Game data
   * @returns {Promise<{ success: boolean, data?: Object, error?: string }>}
   */
  async createGame(gameData) {
    try {
      const newGame = new WerewolfGame(gameData);
      const savedGame = await newGame.save();
      return { success: true, data: savedGame };
    } catch (error) {
      console.error('[Werewolf/GameRepository] Error creating game:', error);
      return { success: false, error: ERROR_CODES.SYSTEM_ERROR };
    }
  }

  /**
   * Find game by ID
   * @param {string} gameId - Game ID
   * @returns {Promise<{ success: boolean, data?: Object, error?: string }>}
   */
  async findById(gameId) {
    try {
      const game = await WerewolfGame.findById(gameId);
      if (!game) {
        return { success: false, error: ERROR_CODES.NOT_FOUND };
      }
      return { success: true, data: game };
    } catch (error) {
      console.error('[Werewolf/GameRepository] Error finding game by ID:', error);
      return { success: false, error: ERROR_CODES.SYSTEM_ERROR };
    }
  }

  /**
   * Update game
   * @param {Object} game - Mongoose game document
   * @returns {Promise<{ success: boolean, data?: Object, error?: string }>}
   */
  async updateGame(game) {
    try {
      const savedGame = await game.save();
      return { success: true, data: savedGame };
    } catch (error) {
      console.error('[Werewolf/GameRepository] Error updating game:', error);
      return { success: false, error: ERROR_CODES.SYSTEM_ERROR };
    }
  }

  /**
   * Delete game by ID
   * @param {string} gameId - Game ID
   * @returns {Promise<{ success: boolean, error?: string }>}
   */
  async deleteGame(gameId) {
    try {
      await WerewolfGame.deleteOne({ _id: gameId });
      return { success: true };
    } catch (error) {
      console.error('[Werewolf/GameRepository] Error deleting game:', error);
      return { success: false, error: ERROR_CODES.SYSTEM_ERROR };
    }
  }

  /**
   * Add player to game
   * @param {Object} game - Mongoose game document
   * @param {Object} playerData - Player data
   * @returns {Promise<{ success: boolean, error?: string }>}
   */
  async addPlayer(game, playerData) {
    try {
      game.players.push(playerData);
      await game.save();
      return { success: true };
    } catch (error) {
      console.error('[Werewolf/GameRepository] Error adding player:', error);
      return { success: false, error: ERROR_CODES.SYSTEM_ERROR };
    }
  }

  /**
   * Remove player from game
   * @param {Object} game - Mongoose game document
   * @param {string} userId - User ID
   * @returns {Promise<{ success: boolean, error?: string }>}
   */
  async removePlayer(game, userId) {
    try {
      const playerIndex = game.players.findIndex(p => p.userId === userId);
      if (playerIndex === -1) {
        return { success: false, error: ERROR_CODES.NOT_FOUND };
      }
      game.players.splice(playerIndex, 1);
      await game.save();
      return { success: true };
    } catch (error) {
      console.error('[Werewolf/GameRepository] Error removing player:', error);
      return { success: false, error: ERROR_CODES.SYSTEM_ERROR };
    }
  }
}

export const gameRepository = new GameRepository();
