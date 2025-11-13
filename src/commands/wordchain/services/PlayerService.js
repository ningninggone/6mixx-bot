/**
 * PlayerService - Business logic cho player management
 * Singleton pattern
 *
 * Responsibilities:
 * - Add/update players in game
 * - Track player statistics
 * - Manage search counts
 * - Calculate rankings
 */
class PlayerService {
  /**
   * Add word cho player (tạo mới hoặc increment existing)
   * Mutates game object in place
   *
   * @param {Object} game - Game object
   * @param {string} userId - User ID
   * @param {string} username - Username
   * @returns {{playerIndex: number, isNewPlayer: boolean}} Player info
   */
  addWord(game, userId, username) {
    const playerIndex = game.players.findIndex(p => p.userId === userId);

    if (playerIndex !== -1) {
      // Existing player - increment word count
      game.players[playerIndex].wordsCount += 1;
      return { playerIndex, isNewPlayer: false };
    } else {
      // New player - add to array
      const newPlayer = {
        userId,
        username,
        wordsCount: 1,
        searchCount: 0
      };
      game.players.push(newPlayer);
      return {
        playerIndex: game.players.length - 1,
        isNewPlayer: true,
        newPlayer
      };
    }
  }

  /**
   * Increment search count cho player
   * Mutates game object in place
   *
   * @param {Object} game - Game object
   * @param {string} userId - User ID
   * @param {string} username - Username (cho trường hợp player mới)
   * @returns {{currentCount: number, isNewPlayer: boolean}} Search count info
   */
  incrementSearchCount(game, userId, username) {
    const playerIndex = game.players.findIndex(p => p.userId === userId);

    if (playerIndex !== -1) {
      // Existing player
      game.players[playerIndex].searchCount += 1;
      return {
        currentCount: game.players[playerIndex].searchCount,
        isNewPlayer: false
      };
    } else {
      // New player (chưa chơi từ nào nhưng đã search)
      const newPlayer = {
        userId,
        username,
        wordsCount: 0,
        searchCount: 1
      };
      game.players.push(newPlayer);
      return { currentCount: 1, isNewPlayer: true, newPlayer };
    }
  }

  /**
   * Get player stats
   * @param {Object} game - Game object
   * @param {string} userId - User ID
   * @returns {Object|null} Player object hoặc null
   */
  getPlayerStats(game, userId) {
    return game.players.find(p => p.userId === userId) || null;
  }

  /**
   * Get rankings (sorted by wordsCount descending)
   * @param {Object} game - Game object
   * @param {number} topN - Số top players (default: all)
   * @returns {Array<Object>} Sorted players array
   */
  getRankings(game, topN = null) {
    // Filter valid players (có wordsCount valid)
    const validPlayers = game.players.filter(p => p && typeof p.wordsCount === 'number');

    // Sort by wordsCount descending
    const sorted = validPlayers.sort((a, b) => b.wordsCount - a.wordsCount);

    // Return top N nếu specified
    return topN ? sorted.slice(0, topN) : sorted;
  }

  /**
   * Calculate total words played
   * @param {Object} game - Game object
   * @returns {number} Total words count
   */
  getTotalWords(game) {
    return game.usedWords ? game.usedWords.length : 0;
  }

  /**
   * Calculate total unique players
   * @param {Object} game - Game object
   * @returns {number} Total players count
   */
  getTotalPlayers(game) {
    return game.players.filter(p => p && typeof p.wordsCount === 'number').length;
  }
}

// Export singleton instance
export const playerService = new PlayerService();
