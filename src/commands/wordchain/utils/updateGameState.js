import { WordChainGame } from '../../../database/models/WordChainGame.js';
import { User } from '../../../database/models/User.js';
import { WORDCHAIN_CONFIG } from '../../../config/wordchain.js';
import { logTransaction } from '../../../commands/coin/utils/coinService.js';
import { COIN_CONFIG } from '../../../config/coin.js';

/**
 * DEPRECATED: Function này không còn dùng nữa
 * Dùng addWordToGame() từ gameStateManager.js thay thế
 *
 * @deprecated
 */
export async function updateGameState() {
  console.warn('⚠️ updateGameState() is deprecated, use addWordToGame() instead');
}

/**
 * Kết thúc game, lấy thống kê từ CACHE và XÓA bản ghi từ DB
 * @param {Object} gameCache - Game object từ cache
 * @param {string} winnerId - ID người thắng
 * @param {string} winnerUsername - Username người thắng
 * @returns {Object} Game stats
 */
export async function endGame(gameCache, winnerId, winnerUsername) {
  if (!gameCache) return null;

  // Tính thời gian chơi
  const endedAt = Date.now();
  const duration = endedAt - gameCache.startedAt;

  // Sắp xếp players theo wordsCount giảm dần (filter null/undefined trước)
  const validPlayers = gameCache.players.filter(p => p && typeof p.wordsCount === 'number');
  const sortedPlayers = validPlayers.sort((a, b) => b.wordsCount - a.wordsCount);

  // Tạo stats object
  const stats = {
    winner: {
      userId: winnerId,
      username: winnerUsername
    },
    startWord: gameCache.startWord,
    finalWord: gameCache.currentWord,
    totalWords: gameCache.usedWords.length,
    totalPlayers: validPlayers.length,
    topPlayers: sortedPlayers.slice(0, WORDCHAIN_CONFIG.TOP_PLAYERS_COUNT),
    duration: duration
  };

  // 🆕 AWARD COIN CHO TẤT CẢ PLAYERS
  try {
    const coinRewards = [];

    for (const player of validPlayers) {
      // Tính coin từ số từ nối được
      const wordReward = player.wordsCount * COIN_CONFIG.WORDCHAIN_WORD_REWARD;
      const searchPenalty = (player.searchCount || 0) * COIN_CONFIG.WORDCHAIN_SEARCH_PENALTY;
      let totalReward = wordReward;

      // Bonus cho winner
      const isWinner = player.userId === winnerId;
      if (isWinner) {
        totalReward += COIN_CONFIG.WORDCHAIN_WINNER_BONUS;
      }

      // Trừ penalty search
      totalReward -= searchPenalty;

      // Award coin (có thể âm) và log transaction
      await User.findOneAndUpdate(
        { userId: player.userId },
        { $inc: { coins: totalReward } },
        { upsert: true }
      );

      // Log transaction cho WordChain
      await logTransaction({
        guildId: gameCache.guildId,
        toUserId: player.userId,
        amount: totalReward,
        type: 'wordchain',
        description: `WordChain reward: ${player.wordsCount} từ${isWinner ? ' + winner bonus' : ''}${player.searchCount > 0 ? ` - ${player.searchCount} search` : ''}`,
        channelId: gameCache.channelId
      });
        coinRewards.push({
          userId: player.userId,
          username: player.username,
          words: player.wordsCount,
          wordReward: wordReward,
          winnerBonus: isWinner ? COIN_CONFIG.WORDCHAIN_WINNER_BONUS : 0,
          searchPenalty: searchPenalty,
          total: totalReward
        });
    }

    // Thêm coin rewards vào stats để hiển thị
    stats.coinRewards = coinRewards;

    console.log(`🎉 WordChain kết thúc: ${coinRewards.length} players nhận coin`);
  } catch (error) {
    console.error('❌ Lỗi khi award coin cho WordChain players:', error);
  }

  // XÓA bản ghi game từ DB
  await WordChainGame.deleteOne({
    channelId: gameCache.channelId,
    endedAt: null
  });

  return stats;
}
