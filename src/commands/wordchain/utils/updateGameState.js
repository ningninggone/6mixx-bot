import { WordChainGame } from '../../../database/models/WordChainGame.js';

/**
 * Cập nhật trạng thái game sau khi có từ mới hợp lệ
 * @param {string} channelId - Channel ID
 * @param {string} newWord - Từ mới
 * @param {Object} author - Discord user object
 */
export async function updateGameState(channelId, newWord, author) {
  const game = await WordChainGame.findOne({
    channelId,
    endedAt: null,
  });

  if (!game) return;

  // Cập nhật từ hiện tại và người chơi cuối
  game.currentWord = newWord;
  game.lastPlayer = {
    userId: author.id,
    username: author.username,
  };

  // Thêm từ vào danh sách đã dùng
  game.usedWords.push(newWord);

  // Cập nhật hoặc thêm player
  const playerIndex = game.players.findIndex((p) => p.userId === author.id);

  if (playerIndex !== -1) {
    game.players[playerIndex].wordsCount += 1;
  } else {
    game.players.push({
      userId: author.id,
      username: author.username,
      wordsCount: 1,
    });
  }

  await game.save();
}

/**
 * Kết thúc game, lấy thống kê và XÓA bản ghi
 * @param {string} channelId - Channel ID
 * @param {string} winnerId - ID người thắng
 * @param {string} winnerUsername - Username người thắng
 * @returns {Object} Game stats
 */
export async function endGame(channelId, winnerId, winnerUsername) {
  const game = await WordChainGame.findOne({
    channelId,
    endedAt: null,
  });

  if (!game) return null;

  // Tính thời gian chơi
  const endedAt = Date.now();
  const duration = endedAt - game.startedAt;

  // Sắp xếp players theo wordsCount giảm dần (filter null trước)
  const sortedPlayers = [...game.players]
    .filter((p) => p && p.wordsCount !== undefined)
    .sort((a, b) => b.wordsCount - a.wordsCount);

  // Tạo stats object trước khi xóa
  const stats = {
    winner: {
      userId: winnerId,
      username: winnerUsername,
    },
    startWord: game.startWord,
    finalWord: game.currentWord,
    totalWords: game.usedWords.length,
    totalPlayers: game.players.length,
    topPlayers: sortedPlayers.slice(0, 10), // Top 10
    duration: duration,
  };

  // XÓA bản ghi game (không lưu vào DB nữa)
  await WordChainGame.deleteOne({ _id: game._id });

  return stats;
}
