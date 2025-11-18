import { WordChainGame } from '../../../database/models/WordChainGame.js';
import { cacheRepository } from './CacheRepository.js';
import { logger } from '../../../utils/logger.js';

/**
 * GameRepository - Data access layer cho WordChain games
 * Singleton pattern
 *
 * Responsibilities:
 * - All DB operations cho games
 * - Convert DB models to domain objects
 * - Handle batch updates
 * - Error handling cho DB operations
 */
class GameRepository {
  /**
   * Tìm active game trong channel
   * @param {string} channelId - Channel ID
   * @returns {Promise<Object|null>} Game object hoặc null
   */
  async findActiveGame(channelId) {
    try {
      const game = await WordChainGame.findOne({
        channelId,
        endedAt: null
      }).lean();

      if (game) {
        // Convert _id to string để serialize được
        const gameState = {
          ...game,
          _id: game._id.toString(),
          usedWordsSet: new Set(game.usedWords) // Cache Set cho O(1) lookup
        };
        return gameState;
      }

      return null;
    } catch (error) {
      logger.error(`❌ Error finding active game for channel ${channelId}`, error, {
        module: 'GameRepository',
        function: 'findActiveGame',
        channelId
      });
      return null;
    }
  }

  /**
   * Tạo game mới
   * @param {Object} gameData - Game data
   * @returns {Promise<Object|null>} Created game object hoặc null
   */
  async createGame(gameData) {
    try {
      const newGame = new WordChainGame(gameData);
      const savedGame = await newGame.save();

      // Convert to plain object với usedWordsSet
      const gameState = {
        ...savedGame.toObject(),
        _id: savedGame._id.toString(),
        usedWordsSet: new Set(savedGame.usedWords || [])
      };

      return gameState;
    } catch (error) {
      logger.error('❌ Error creating game', error, {
        module: 'GameRepository',
        function: 'createGame',
        channelId: gameData.channelId
      });
      return null;
    }
  }

  /**
   * Update game (simple update, không batch)
   * @param {string} channelId - Channel ID
   * @param {Object} updates - Updates object
   * @returns {Promise<boolean>} Success status
   */
  async updateGame(channelId, updates) {
    try {
      await WordChainGame.updateOne({ channelId, endedAt: null }, { $set: updates });
      return true;
    } catch (error) {
      logger.error(`❌ Error updating game for channel ${channelId}`, error, {
        module: 'GameRepository',
        function: 'updateGame',
        channelId
      });
      return false;
    }
  }

  /**
   * Xóa game (soft delete bằng cách set endedAt)
   * @param {string} channelId - Channel ID
   * @returns {Promise<boolean>} Success status
   */
  async deleteGame(channelId) {
    try {
      await WordChainGame.updateOne(
        { channelId, endedAt: null },
        { $set: { endedAt: Date.now() } }
      );
      return true;
    } catch (error) {
      logger.error(`❌ Error deleting game for channel ${channelId}`, error, {
        module: 'GameRepository',
        function: 'deleteGame',
        channelId
      });
      return false;
    }
  }

  /**
   * Hard delete games (dùng khi cleanup)
   * @param {Array<string>} channelIds - Array of channel IDs
   * @returns {Promise<boolean>} Success status
   */
  async hardDeleteGames(channelIds) {
    try {
      await WordChainGame.deleteMany({
        channelId: { $in: channelIds },
        endedAt: null
      });
      return true;
    } catch (error) {
      logger.error('❌ Error hard deleting games', error, {
        module: 'GameRepository',
        function: 'hardDeleteGames',
        channelIdsCount: channelIds.length
      });
      return false;
    }
  }

  /**
   * Queue word update để batch
   * @param {string} channelId - Channel ID
   * @param {string} word - Word added
   * @param {Object} lastPlayer - Last player info
   * @param {number} playerIndex - Player index in array
   * @param {Object} newPlayer - New player object (if new)
   */
  queueWordUpdate(channelId, word, lastPlayer, playerIndex, newPlayer) {
    cacheRepository.queueUpdate(
      channelId,
      {
        word,
        currentWord: word,
        lastPlayer,
        playerIndex,
        newPlayer
      },
      this.flushBatchUpdates.bind(this)
    );
  }

  /**
   * Flush batch updates vào DB
   * @param {string} channelId - Channel ID
   * @param {Array} updates - Array of updates
   */
  async flushBatchUpdates(channelId, updates) {
    if (!updates || updates.length === 0) return;

    try {
      // Lấy update cuối cùng cho currentWord và lastPlayer
      const lastUpdate = updates[updates.length - 1];

      // Gom tất cả words vào 1 array
      const allWords = updates.map(u => u.word);

      // Chuẩn bị DB update
      const dbUpdate = {
        $set: {
          currentWord: lastUpdate.currentWord,
          lastPlayer: lastUpdate.lastPlayer
        },
        $push: { usedWords: { $each: allWords } }
      };

      // Xử lý player updates
      const playerUpdates = new Map();

      for (const update of updates) {
        if (update.newPlayer) {
          // Player mới
          playerUpdates.set(update.newPlayer.userId, {
            type: 'new',
            player: update.newPlayer
          });
        } else if (update.playerIndex !== -1) {
          // Player cũ - gom increments
          const existing = playerUpdates.get(update.lastPlayer.userId);
          if (existing && existing.type === 'increment') {
            existing.increment += 1;
          } else {
            playerUpdates.set(update.lastPlayer.userId, {
              type: 'increment',
              index: update.playerIndex,
              increment: 1
            });
          }
        }
      }

      // Apply player updates
      const newPlayers = [];
      const incrementOps = {};

      for (const playerUpdate of playerUpdates.values()) {
        if (playerUpdate.type === 'new') {
          newPlayers.push(playerUpdate.player);
        } else if (playerUpdate.type === 'increment') {
          incrementOps[`players.${playerUpdate.index}.wordsCount`] = playerUpdate.increment;
        }
      }

      // Strategy: Push new players trước, sau đó increment
      // Để tránh index conflict khi có cả new và increment trong cùng batch

      // Query 1: Update words + push new players (nếu có)
      if (newPlayers.length > 0) {
        dbUpdate.$push.players = { $each: newPlayers };
      }
      await WordChainGame.updateOne({ channelId, endedAt: null }, dbUpdate);

      // Query 2: Increment existing players (nếu có)
      if (Object.keys(incrementOps).length > 0) {
        await WordChainGame.updateOne({ channelId, endedAt: null }, { $inc: incrementOps });
      }

      const dbWrites = 1 + (Object.keys(incrementOps).length > 0 ? 1 : 0);
      logger.info(`✅ Batch update: ${updates.length} operations → ${dbWrites} DB write(s)`, {
        module: 'GameRepository',
        function: 'flushBatchUpdates',
        channelId,
        operationsCount: updates.length,
        dbWrites
      });
    } catch (err) {
      logger.error('❌ Lỗi khi batch update game state', err, {
        module: 'GameRepository',
        function: 'flushBatchUpdates',
        channelId
      });
    }
  }

  /**
   * Flush tất cả pending updates (dùng khi shutdown)
   * @returns {Promise<void>}
   */
  async flushAllPendingUpdates() {
    await cacheRepository.flushAllPendingUpdates(this.flushBatchUpdates.bind(this));
  }

  /**
   * Load game từ DB vào cache
   * @param {string} channelId - Channel ID
   * @returns {Promise<Object|null>} Game object hoặc null
   */
  async loadToCache(channelId) {
    const game = await this.findActiveGame(channelId);
    if (game) {
      cacheRepository.set(channelId, game);
    }
    return game;
  }

  /**
   * Get game từ cache hoặc load từ DB
   * @param {string} channelId - Channel ID
   * @returns {Promise<Object|null>} Game object hoặc null
   */
  async getOrLoadGame(channelId) {
    // Kiểm tra cache trước
    let game = cacheRepository.get(channelId);
    if (game) return game;

    // Nếu chưa có, load từ DB
    return await this.loadToCache(channelId);
  }
}

// Export singleton instance
export const gameRepository = new GameRepository();
