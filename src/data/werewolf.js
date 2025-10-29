/**
 * Cấu hình vai trò và phân bổ cho game Ma Sói
 */

// ============================================
// ĐỊNH NGHĨA VAI TRÒ
// ============================================

export const WEREWOLF_ROLES = {
  // Phe Sói
  WEREWOLF: {
    id: 'werewolf',
    name: 'Sói Thường',
    team: 'werewolves',
    description: 'Mỗi đêm sói sẽ chọn 1 người để giết',
    emoji: '🐺',
    hasNightAction: true,
    actionOrder: 4, // Đàn sói hành động thứ 4
  },
  SLEEP_WOLF: {
    id: 'sleep_wolf',
    name: 'Sói Gây Mê',
    team: 'werewolves',
    description:
      'Mỗi đêm chọn 1 người để gây mê, người đó không nói được vào sáng hôm sau',
    emoji: '😴',
    hasNightAction: true,
    actionOrder: 3,
  },
  CURSE_WOLF: {
    id: 'curse_wolf',
    name: 'Sói Nguyền',
    team: 'werewolves',
    description: 'Có 1 lần nguyền biến người bị sói cắn thành sói',
    emoji: '🌙',
    hasNightAction: true,
    actionOrder: 5,
  },

  // Phe Dân làng
  VILLAGER: {
    id: 'villager',
    name: 'Dân Thường',
    team: 'villagers',
    description: 'Không có kỹ năng đặc biệt',
    emoji: '👤',
    hasNightAction: false,
  },
  SEER: {
    id: 'seer',
    name: 'Tiên Tri',
    team: 'villagers',
    description: 'Mỗi đêm có thể soi 1 người để biết họ có phải sói hay không',
    emoji: '🔮',
    hasNightAction: true,
    actionOrder: 2,
  },
  GUARD: {
    id: 'guard',
    name: 'Bảo Vệ',
    team: 'villagers',
    description:
      'Mỗi đêm bảo vệ 1 người khỏi sói cắn (không thể bảo vệ 1 người 2 đêm liên tiếp)',
    emoji: '🛡️',
    hasNightAction: true,
    actionOrder: 1,
  },
  WITCH: {
    id: 'witch',
    name: 'Phù Thủy',
    team: 'villagers',
    description: 'Có 1 bình cứu và 1 bình độc (mỗi loại dùng 1 lần)',
    emoji: '🧙',
    hasNightAction: true,
    actionOrder: 6,
  },
  HUNTER: {
    id: 'hunter',
    name: 'Thợ Săn',
    team: 'villagers',
    description: 'Khi chết có thể bắn 1 người',
    emoji: '🏹',
    hasNightAction: false, // Action khi chết, không phải night action
    actionOrder: 7,
  },
};

// ============================================
// PHÂN BỔ VAI TRÒ THEO SỐ NGƯỜI CHƠI
// ============================================

/**
 * Role distribution based on player count
 * Format: { werewolf: số lượng, sleep_wolf: số lượng, ... }
 */
export const ROLE_DISTRIBUTION = {
  5: {
    werewolf: 0,
    sleep_wolf: 1,
    curse_wolf: 0,
    seer: 1,
    guard: 0,
    witch: 0,
    hunter: 0,
    villager: 3,
  },
  6: {
    werewolf: 2,
    sleep_wolf: 0,
    curse_wolf: 0,
    seer: 1,
    guard: 1,
    witch: 0,
    hunter: 0,
    villager: 2,
  },
  7: {
    werewolf: 2,
    sleep_wolf: 0,
    curse_wolf: 0,
    seer: 1,
    guard: 1,
    witch: 0,
    hunter: 0,
    villager: 3,
  },
  8: {
    werewolf: 1,
    sleep_wolf: 1,
    curse_wolf: 0,
    seer: 1,
    guard: 1,
    witch: 1,
    hunter: 0,
    villager: 3,
  },
  9: {
    werewolf: 2,
    sleep_wolf: 1,
    curse_wolf: 0,
    seer: 1,
    guard: 1,
    witch: 1,
    hunter: 0,
    villager: 3,
  },
  10: {
    werewolf: 2,
    sleep_wolf: 1,
    curse_wolf: 0,
    seer: 1,
    guard: 1,
    witch: 1,
    hunter: 1,
    villager: 3,
  },
  11: {
    werewolf: 2,
    sleep_wolf: 1,
    curse_wolf: 0,
    seer: 1,
    guard: 1,
    witch: 1,
    hunter: 1,
    villager: 4,
  },
  12: {
    werewolf: 1,
    sleep_wolf: 1,
    curse_wolf: 1,
    seer: 1,
    guard: 1,
    witch: 1,
    hunter: 1,
    villager: 5,
  },
  13: {
    werewolf: 1,
    sleep_wolf: 1,
    curse_wolf: 1,
    seer: 1,
    guard: 1,
    witch: 1,
    hunter: 1,
    villager: 6,
  },
  14: {
    werewolf: 2,
    sleep_wolf: 1,
    curse_wolf: 1,
    seer: 1,
    guard: 1,
    witch: 1,
    hunter: 1,
    villager: 7,
  },
  15: {
    werewolf: 2,
    sleep_wolf: 1,
    curse_wolf: 1,
    seer: 1,
    guard: 1,
    witch: 1,
    hunter: 1,
    villager: 7,
  },
  16: {
    werewolf: 2,
    sleep_wolf: 1,
    curse_wolf: 1,
    seer: 1,
    guard: 1,
    witch: 1,
    hunter: 1,
    villager: 8,
  },
  17: {
    werewolf: 2,
    sleep_wolf: 1,
    curse_wolf: 1,
    seer: 1,
    guard: 1,
    witch: 1,
    hunter: 1,
    villager: 9,
  },
  18: {
    werewolf: 3,
    sleep_wolf: 1,
    curse_wolf: 1,
    seer: 1,
    guard: 1,
    witch: 1,
    hunter: 1,
    villager: 9,
  },
  19: {
    werewolf: 3,
    sleep_wolf: 1,
    curse_wolf: 1,
    seer: 1,
    guard: 1,
    witch: 1,
    hunter: 1,
    villager: 10,
  },
  20: {
    werewolf: 4,
    sleep_wolf: 1,
    curse_wolf: 1,
    seer: 1,
    guard: 1,
    witch: 1,
    hunter: 1,
    villager: 10,
  },
};

// ============================================
// HELPER FUNCTIONS
// ============================================

/**
 * Lấy role distribution theo số người chơi
 * @param {number} playerCount - Số lượng người chơi
 * @returns {Object|null} Role distribution hoặc null nếu không hợp lệ
 */
export function getRoleDistribution(playerCount) {
  if (playerCount < 5 || playerCount > 20) {
    return null;
  }
  return ROLE_DISTRIBUTION[playerCount];
}

/**
 * Shuffle array (Fisher-Yates algorithm)
 * @param {Array} array - Array cần shuffle
 * @returns {Array} Array đã được shuffle
 */
export function shuffleArray(array) {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

/**
 * Phân chia vai trò ngẫu nhiên cho players
 * @param {number} playerCount - Số lượng người chơi
 * @returns {Array<string>} Mảng role IDs đã shuffle
 */
export function assignRoles(playerCount) {
  const distribution = getRoleDistribution(playerCount);
  if (!distribution) {
    throw new Error('Invalid player count');
  }

  const roles = [];

  // Tạo mảng roles theo distribution
  Object.entries(distribution).forEach(([roleId, count]) => {
    for (let i = 0; i < count; i++) {
      roles.push(roleId);
    }
  });

  // Shuffle roles
  return shuffleArray(roles);
}

/**
 * Lấy thông tin role theo ID
 * @param {string} roleId - Role ID
 * @returns {Object|null} Role info hoặc null nếu không tìm thấy
 */
export function getRoleInfo(roleId) {
  const role = Object.values(WEREWOLF_ROLES).find((r) => r.id === roleId);
  return role || null;
}

/**
 * Format role list cho embed display
 * @param {number} playerCount - Số lượng người chơi
 * @returns {string} Formatted role list
 */
export function formatRoleList(playerCount) {
  const distribution = getRoleDistribution(playerCount);
  if (!distribution) {
    return 'Số người chơi không hợp lệ (5-20 người)';
  }

  const lines = [];
  Object.entries(distribution).forEach(([roleId, count]) => {
    if (count > 0) {
      const roleInfo = getRoleInfo(roleId);
      if (roleInfo) {
        lines.push(`${roleInfo.emoji} ${roleInfo.name} – ${count}`);
      }
    }
  });

  return lines.join('\n');
}
