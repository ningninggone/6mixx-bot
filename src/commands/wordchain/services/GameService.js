import { gameRepository, cacheRepository } from '../repositories/index.js';
import { playerService } from './PlayerService.js';
import { rewardService } from './RewardService.js';
import { TOP_PLAYERS_COUNT } from '../utils/constants.js';
import { logger } from '../../../utils/logger.js';

/**
 * GameService - Core business logic cho game lifecycle
 * Singleton pattern
 *
 * Responsibilities:
 * - Start/reset/end games
 * - Orchestrate game flow
 * - Calculate game statistics
 * - Auto-restart games
 */
class GameService {
  /**
   * Start new game
   * @param {string} guildId - Guild ID
   * @param {string} channelId - Channel ID
   * @param {string} startWord - Starting word
   * @returns {Promise<{success: boolean, data?: Object, error?: string}>} Result object
   */
  async startGame(guildId, channelId, startWord) {
    try {
      // Create game object
      const gameData = {
        guildId,
        channelId,
        startWord,
        currentWord: startWord,
        usedWords: [startWord],
        players: [],
        lastPlayer: null,
        startedAt: Date.now(),
        endedAt: null
      };

      // Save to DB
      const savedGame = await gameRepository.createGame(gameData);

      if (!savedGame) {
        return { success: false, error: 'FAILED_TO_CREATE_GAME' };
      }

      // Cache game
      cacheRepository.set(channelId, savedGame);

      logger.info(`WordChain game bắt đầu tại channel ${channelId} với từ khởi đầu: ${startWord}`, {
        module: 'GameService',
        function: 'startGame',
        channelId,
        startWord
      });

      return { success: true, data: savedGame };
    } catch (error) {
      logger.error('[GameService] Error starting game', error, {
        module: 'GameService',
        function: 'startGame',
        channelId
      });
      return { success: false, error: 'SYSTEM_ERROR' };
    }
  }

  /**
   * Reset game (delete old, create new)
   * @param {string} guildId - Guild ID
   * @param {string} channelId - Channel ID
   * @param {string} startWord - Starting word
   * @returns {Promise<{success: boolean, data?: Object, error?: string}>} Result object
   */
  async resetGame(guildId, channelId, startWord) {
    try {
      // Delete old game
      await gameRepository.hardDeleteGames([channelId]);

      // Remove from cache
      cacheRepository.delete(channelId);

      // Start new game
      return await this.startGame(guildId, channelId, startWord);
    } catch (error) {
      logger.error('[GameService] Error resetting game', error, {
        module: 'GameService',
        function: 'resetGame',
        channelId
      });
      return { success: false, error: 'SYSTEM_ERROR' };
    }
  }

  /**
   * End game và calculate stats
   * @param {Object} game - Game object from cache
   * @param {string} winnerId - Winner user ID
   * @param {string} winnerUsername - Winner username
   * @returns {Promise<{success: boolean, data?: Object, error?: string}>} Result object with stats
   */
  async endGame(game, winnerId, winnerUsername) {
    try {
      if (!game) {
        return { success: false, error: 'GAME_NOT_FOUND' };
      }

      const channelId = game.channelId;

      // Calculate game duration
      const endedAt = Date.now();
      const duration = endedAt - game.startedAt;

      // Get rankings
      const topPlayers = playerService.getRankings(game, TOP_PLAYERS_COUNT);

      // Calculate coin rewards
      const rewards = rewardService.calculateRewards(game.players, winnerId);

      // Award coins
      await rewardService.awardCoins(rewards, channelId);

      // Log completion
      logger.info(`🎉 WordChain kết thúc: ${rewards.length} players nhận coin`, {
        module: 'GameService',
        function: 'endGame',
        channelId,
        playersCount: rewards.length
      });

      // Hard delete game from DB
      await gameRepository.hardDeleteGames([channelId]);

      // Remove from cache
      cacheRepository.delete(channelId);

      // Return stats
      const stats = {
        winner: {
          userId: winnerId,
          username: winnerUsername
        },
        startWord: game.startWord,
        finalWord: game.currentWord,
        totalWords: playerService.getTotalWords(game),
        totalPlayers: playerService.getTotalPlayers(game),
        topPlayers,
        duration,
        coinRewards: rewards
      };

      return { success: true, data: stats };
    } catch (error) {
      const channelId = game?.channelId;
      logger.error('[GameService] Error ending game', error, {
        module: 'GameService',
        function: 'endGame',
        channelId
      });
      return { success: false, error: 'SYSTEM_ERROR' };
    }
  }

  /**
   * Auto-restart game (tạo game mới sau khi game cũ kết thúc)
   * @param {string} guildId - Guild ID
   * @param {string} channelId - Channel ID
   * @param {string} startWord - Starting word
   * @returns {Promise<{success: boolean, data?: Object, error?: string}>} Result object
   */
  async autoRestartGame(guildId, channelId, startWord) {
    // Just start a new game (old game đã bị xóa bởi endGame)
    return await this.startGame(guildId, channelId, startWord);
  }

  /**
   * Get active game for channel
   * @param {string} channelId - Channel ID
   * @returns {Promise<{success: boolean, data?: Object, error?: string}>} Result object
   */
  async getActiveGame(channelId) {
    try {
      const game = await gameRepository.getOrLoadGame(channelId);

      if (!game) {
        return { success: false, error: 'GAME_NOT_FOUND' };
      }

      return { success: true, data: game };
    } catch (error) {
      logger.error('[GameService] Error getting active game', error, {
        module: 'GameService',
        function: 'getActiveGame',
        channelId
      });
      return { success: false, error: 'SYSTEM_ERROR' };
    }
  }

  /**
   * Delete old games (cleanup)
   * @param {Array<string>} channelIds - Array of channel IDs
   * @returns {Promise<{success: boolean}>} Result object
   */
  async deleteOldGames(channelIds) {
    try {
      // Remove from cache
      channelIds.forEach(id => cacheRepository.delete(id));

      // Delete from DB
      await gameRepository.hardDeleteGames(channelIds);

      return { success: true };
    } catch (error) {
      logger.error('[GameService] Error deleting old games', error, {
        module: 'GameService',
        function: 'deleteOldGames',
        channelIdsCount: channelIds.length
      });
      return { success: false, error: 'SYSTEM_ERROR' };
    }
  }

  /**
   * Update game config in guild DB
   * @param {string} guildId - Guild ID
   * @param {string} channelId - Channel ID
   * @returns {Promise<{success: boolean}>} Result object
   */
  async updateGameConfig(guildId, channelId) {
    try {
      const { Guild } = await import('../../../database/models/Guild.js');

      await Guild.findOneAndUpdate(
        { guildId },
        {
          $set: {
            'wordChainConfig.playChannelId': channelId
          }
        },
        { upsert: true }
      );

      return { success: true };
    } catch (error) {
      logger.error('[GameService] Error updating game config', error, {
        module: 'GameService',
        function: 'updateGameConfig',
        channelId
      });
      return { success: false, error: 'SYSTEM_ERROR' };
    }
  }
}

// Export singleton instance
export const gameService = new GameService();
