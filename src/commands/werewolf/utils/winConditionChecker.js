import { WEREWOLF_CONFIG } from '../../../config/werewolf.js';

/**
 * Kiểm tra điều kiện thắng của game Ma Sói
 * @param {WerewolfGame} game - Game object
 * @returns {string|null} 'villagers', 'werewolves', hoặc null nếu chưa có ai thắng
 */
export function checkWinCondition(game) {
  const alivePlayers = game.players.filter((p) => p.isAlive);

  // Đếm số sói và dân làng còn sống
  const aliveWolves = alivePlayers.filter((p) =>
    [
      WEREWOLF_CONFIG.ROLES.WEREWOLF,
      WEREWOLF_CONFIG.ROLES.SLEEP_WOLF,
      WEREWOLF_CONFIG.ROLES.CURSE_WOLF,
    ].includes(p.role)
  );

  const aliveVillagers = alivePlayers.filter(
    (p) =>
      ![
        WEREWOLF_CONFIG.ROLES.WEREWOLF,
        WEREWOLF_CONFIG.ROLES.SLEEP_WOLF,
        WEREWOLF_CONFIG.ROLES.CURSE_WOLF,
      ].includes(p.role)
  );

  const wolfCount = aliveWolves.length;
  const villagerCount = aliveVillagers.length;

  // Điều kiện thắng của Sói: Số sói >= số dân làng
  if (wolfCount >= villagerCount && wolfCount > 0) {
    return WEREWOLF_CONFIG.WIN_CONDITIONS.WOLVES;
  }

  // Điều kiện thắng của Dân làng: Tất cả sói chết
  if (wolfCount === 0) {
    return WEREWOLF_CONFIG.WIN_CONDITIONS.VILLAGERS;
  }

  // Chưa có ai thắng
  return null;
}
