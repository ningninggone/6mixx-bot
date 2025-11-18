import { WerewolfGame } from '../../../database/models/WerewolfGame.js';
import { logger } from '../../../utils/logger.js';

/**
 * WerewolfGameRepository - Data access layer for WerewolfGame model
 * Singleton pattern
 *
 * Responsibilities:
 * - All database operations for WerewolfGame
 * - CRUD operations
 * - Query optimization
 */
class WerewolfGameRepository {
  /**
   * Find game by ID
   * @param {string} gameId - Game ID
   * @returns {Promise<{success: boolean, data?: Object, error?: string}>}
   */
  async findById(gameId) {
    try {
      const game = await WerewolfGame.findById(gameId).lean();
      if (!game) {
        return { success: false, error: 'GAME_NOT_FOUND' };
      }
      return { success: true, data: game };
    } catch (error) {
      logger.error('[WerewolfGameRepository] Error finding game by ID', error, {
        module: 'WerewolfGameRepository',
        function: 'findById',
        gameId
      });
      return { success: false, error: 'DATABASE_ERROR' };
    }
  }

  /**
   * Find active game by guild ID
   * @param {string} guildId - Discord guild ID
   * @returns {Promise<{success: boolean, data?: Object, error?: string}>}
   */
  async findActiveByGuild(guildId) {
    try {
      const game = await WerewolfGame.findOne({
        guildId,
        status: { $in: ['waiting', 'starting', 'night', 'day', 'voting'] }
      }).lean();

      if (!game) {
        return { success: false, error: 'NO_ACTIVE_GAME' };
      }
      return { success: true, data: game };
    } catch (error) {
      logger.error('[WerewolfGameRepository] Error finding active game', error, {
        module: 'WerewolfGameRepository',
        function: 'findActiveByGuild',
        guildId
      });
      return { success: false, error: 'DATABASE_ERROR' };
    }
  }

  /**
   * Find active game by channel ID
   * @param {string} channelId - Discord channel ID
   * @returns {Promise<{success: boolean, data?: Object, error?: string}>}
   */
  async findActiveByChannel(channelId) {
    try {
      const game = await WerewolfGame.findOne({
        channelId,
        status: { $in: ['waiting', 'starting', 'night', 'day', 'voting'] }
      }).lean();

      if (!game) {
        return { success: false, error: 'NO_ACTIVE_GAME' };
      }
      return { success: true, data: game };
    } catch (error) {
      logger.error('[WerewolfGameRepository] Error finding active game by channel', error, {
        module: 'WerewolfGameRepository',
        function: 'findActiveByChannel',
        channelId
      });
      return { success: false, error: 'DATABASE_ERROR' };
    }
  }

  /**
   * Create new game
   * @param {Object} gameData - Game data
   * @returns {Promise<{success: boolean, data?: Object, error?: string}>}
   */
  async create(gameData) {
    try {
      const game = new WerewolfGame(gameData);
      const savedGame = await game.save();
      return { success: true, data: savedGame.toObject() };
    } catch (error) {
      logger.error('[WerewolfGameRepository] Error creating game', error, {
        module: 'WerewolfGameRepository',
        function: 'create',
        guildId: gameData.guildId
      });
      return { success: false, error: 'CREATE_FAILED' };
    }
  }

  /**
   * Update game
   * @param {string} gameId - Game ID
   * @param {Object} updates - Update data
   * @returns {Promise<{success: boolean, data?: Object, error?: string}>}
   */
  async update(gameId, updates) {
    try {
      const game = await WerewolfGame.findByIdAndUpdate(
        gameId,
        { $set: updates },
        { new: true }
      ).lean();

      if (!game) {
        return { success: false, error: 'GAME_NOT_FOUND' };
      }

      return { success: true, data: game };
    } catch (error) {
      logger.error('[WerewolfGameRepository] Error updating game', error, {
        module: 'WerewolfGameRepository',
        function: 'update',
        gameId
      });
      return { success: false, error: 'UPDATE_FAILED' };
    }
  }

  /**
   * Update game state (specific fields)
   * @param {string} gameId - Game ID
   * @param {Object} stateUpdates - State updates
   * @returns {Promise<{success: boolean, data?: Object, error?: string}>}
   */
  async updateState(gameId, stateUpdates) {
    try {
      const game = await WerewolfGame.findByIdAndUpdate(
        gameId,
        {
          $set: {
            ...stateUpdates,
            updatedAt: new Date()
          }
        },
        { new: true }
      ).lean();

      if (!game) {
        return { success: false, error: 'GAME_NOT_FOUND' };
      }

      return { success: true, data: game };
    } catch (error) {
      logger.error('[WerewolfGameRepository] Error updating game state', error, {
        module: 'WerewolfGameRepository',
        function: 'updateState',
        gameId
      });
      return { success: false, error: 'UPDATE_FAILED' };
    }
  }

  /**
   * Delete game
   * @param {string} gameId - Game ID
   * @returns {Promise<{success: boolean, error?: string}>}
   */
  async delete(gameId) {
    try {
      await WerewolfGame.findByIdAndDelete(gameId);
      return { success: true };
    } catch (error) {
      logger.error('[WerewolfGameRepository] Error deleting game', error, {
        module: 'WerewolfGameRepository',
        function: 'delete',
        gameId
      });
      return { success: false, error: 'DELETE_FAILED' };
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
      const game = await WerewolfGame.findByIdAndUpdate(
        gameId,
        { $push: { players: playerData } },
        { new: true }
      ).lean();

      if (!game) {
        return { success: false, error: 'GAME_NOT_FOUND' };
      }

      return { success: true, data: game };
    } catch (error) {
      logger.error('[WerewolfGameRepository] Error adding player', error, {
        module: 'WerewolfGameRepository',
        function: 'addPlayer',
        gameId,
        userId: playerData.userId
      });
      return { success: false, error: 'UPDATE_FAILED' };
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
      const game = await WerewolfGame.findByIdAndUpdate(
        gameId,
        { $pull: { players: { userId } } },
        { new: true }
      ).lean();

      if (!game) {
        return { success: false, error: 'GAME_NOT_FOUND' };
      }

      return { success: true, data: game };
    } catch (error) {
      logger.error('[WerewolfGameRepository] Error removing player', error, {
        module: 'WerewolfGameRepository',
        function: 'removePlayer',
        gameId,
        userId
      });
      return { success: false, error: 'UPDATE_FAILED' };
    }
  }

  /**
   * Update player in game
   * @param {string} gameId - Game ID
   * @param {string} userId - User ID
   * @param {Object} playerUpdates - Player updates
   * @returns {Promise<{success: boolean, data?: Object, error?: string}>}
   */
  async updatePlayer(gameId, userId, playerUpdates) {
    try {
      const game = await WerewolfGame.findOneAndUpdate(
        { _id: gameId, 'players.userId': userId },
        { $set: { 'players.$': playerUpdates } },
        { new: true }
      ).lean();

      if (!game) {
        return { success: false, error: 'GAME_NOT_FOUND' };
      }

      return { success: true, data: game };
    } catch (error) {
      logger.error('[WerewolfGameRepository] Error updating player', error, {
        module: 'WerewolfGameRepository',
        function: 'updatePlayer',
        gameId,
        userId
      });
      return { success: false, error: 'UPDATE_FAILED' };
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
      const game = await WerewolfGame.findByIdAndUpdate(
        gameId,
        { $set: { currentNightActions: nightActions } },
        { new: true }
      ).lean();

      if (!game) {
        return { success: false, error: 'GAME_NOT_FOUND' };
      }

      return { success: true, data: game };
    } catch (error) {
      logger.error('[WerewolfGameRepository] Error updating night actions', error, {
        module: 'WerewolfGameRepository',
        function: 'updateNightActions',
        gameId
      });
      return { success: false, error: 'UPDATE_FAILED' };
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
      const game = await WerewolfGame.findByIdAndUpdate(
        gameId,
        {
          $set: {
            currentDayVotes: dayVotes,
            dayAllVoted: allVoted
          }
        },
        { new: true }
      ).lean();

      if (!game) {
        return { success: false, error: 'GAME_NOT_FOUND' };
      }

      return { success: true, data: game };
    } catch (error) {
      logger.error('[WerewolfGameRepository] Error updating day votes', error, {
        module: 'WerewolfGameRepository',
        function: 'updateDayVotes',
        gameId
      });
      return { success: false, error: 'UPDATE_FAILED' };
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
      const game = await WerewolfGame.findByIdAndUpdate(
        gameId,
        {
          $set: {
            mayorVotes: mayorVotes,
            mayorAllVoted: allVoted
          }
        },
        { new: true }
      ).lean();

      if (!game) {
        return { success: false, error: 'GAME_NOT_FOUND' };
      }

      return { success: true, data: game };
    } catch (error) {
      logger.error('[WerewolfGameRepository] Error updating mayor votes', error, {
        module: 'WerewolfGameRepository',
        function: 'updateMayorVotes',
        gameId
      });
      return { success: false, error: 'UPDATE_FAILED' };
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
      const game = await WerewolfGame.findByIdAndUpdate(
        gameId,
        {
          $set: {
            status: 'ended',
            winner: winner,
            endedAt: new Date()
          }
        },
        { new: true }
      ).lean();

      if (!game) {
        return { success: false, error: 'GAME_NOT_FOUND' };
      }

      return { success: true, data: game };
    } catch (error) {
      logger.error('[WerewolfGameRepository] Error ending game', error, {
        module: 'WerewolfGameRepository',
        function: 'endGame',
        gameId,
        winner
      });
      return { success: false, error: 'UPDATE_FAILED' };
    }
  }
}

export const werewolfGameRepository = new WerewolfGameRepository();
