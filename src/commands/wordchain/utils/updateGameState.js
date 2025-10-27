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
 * Kết thúc game và trả về thống kê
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

  // Cập nhật winner và endedAt
  game.winner = {
    userId: winnerId,
    username: winnerUsername,
  };
  game.endedAt = Date.now();

  await game.save();

  // Sắp xếp players theo wordsCount giảm dần
  const sortedPlayers = [...game.players].sort(
    (a, b) => b.wordsCount - a.wordsCount
  );

  return {
    winner: game.winner,
    startWord: game.startWord,
    finalWord: game.currentWord,
    totalWords: game.usedWords.length,
    totalPlayers: game.players.length,
    topPlayers: sortedPlayers.slice(0, 10), // Top 10
    duration: game.endedAt - game.startedAt,
  };
}
