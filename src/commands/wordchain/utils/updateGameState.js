import { WordChainGame } from '../../../database/models/WordChainGame.js';
import { WORDCHAIN_CONFIG } from '../../../config/wordchain.js';
import { addCoins } from '../../../commands/coin/utils/coinService.js';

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
      const wordReward = player.wordsCount * 100; // 100 coin/từ
      const searchPenalty = (player.searchCount || 0) * 100; // 100 coin/search
      let totalReward = wordReward;

      // Bonus 1000 coin cho winner
      const isWinner = player.userId === winnerId;
      if (isWinner) {
        totalReward += 1000;
      }

      // Trừ penalty search
      totalReward -= searchPenalty;

      // Award coin (có thể âm)
      await addCoins(player.userId, totalReward);
      coinRewards.push({
        userId: player.userId,
        username: player.username,
        words: player.wordsCount,
        wordReward: wordReward,
        winnerBonus: isWinner ? 1000 : 0,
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
