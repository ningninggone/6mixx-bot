import { WIN_CONDITIONS } from './constants.js';
import { isWolfRole } from './helpers.js';

/**
 * Kiểm tra điều kiện thắng của game Ma Sói
 * @param {WerewolfGame} game - Game object
 * @returns {string|null} 'villagers', 'wolves', hoặc null nếu chưa có ai thắng
 */
export function checkWinCondition(game) {
  const alivePlayers = game.players.filter(p => p.isAlive);

  // Đếm số sói và dân làng còn sống
  const aliveWolves = alivePlayers.filter(p => isWolfRole(p.role));
  const aliveVillagers = alivePlayers.filter(p => !isWolfRole(p.role));

  const wolfCount = aliveWolves.length;
  const villagerCount = aliveVillagers.length;

  // Điều kiện thắng của Sói: Số sói >= số dân làng
  if (wolfCount >= villagerCount && wolfCount > 0) {
    return WIN_CONDITIONS.WOLVES;
  }

  // Điều kiện thắng của Dân làng: Tất cả sói chết
  if (wolfCount === 0) {
    return WIN_CONDITIONS.VILLAGERS;
  }

  // Chưa có ai thắng
  return null;
}
