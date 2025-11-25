/**
 * VIP System Data & Functions
 * Complete VIP system data and utility functions
 */

export const VIP_LEVELS = [
  {
    level: 0,
    multiplier: 1.0,
    costUpgrade: 0,
    dailyTransferLimit: 100000,
    transferFee: 0.1, // 10%
    dailyReward: 1000,
    roleId: '1441495091976867982'
  },
  {
    level: 1,
    multiplier: 1.1,
    costUpgrade: 200000,
    dailyTransferLimit: 200000,
    transferFee: 0.095, // 9.5%
    dailyReward: 2000,
    roleId: '1441495086604095679'
  },
  {
    level: 2,
    multiplier: 1.2,
    costUpgrade: 260000,
    dailyTransferLimit: 300000,
    transferFee: 0.09, // 9.0%
    dailyReward: 3000,
    roleId: '1441495079331303425'
  },
  {
    level: 3,
    multiplier: 1.3,
    costUpgrade: 330000,
    dailyTransferLimit: 400000,
    transferFee: 0.085, // 8.5%
    dailyReward: 4000,
    roleId: '1441495073714995360'
  },
  {
    level: 4,
    multiplier: 1.4,
    costUpgrade: 410000,
    dailyTransferLimit: 600000,
    transferFee: 0.08, // 8.0%
    dailyReward: 5000,
    roleId: '1441495067960545351'
  },
  {
    level: 5,
    multiplier: 1.5,
    costUpgrade: 500000,
    dailyTransferLimit: 800000,
    transferFee: 0.075, // 7.5%
    dailyReward: 6000,
    roleId: '1441495062394441929'
  },
  {
    level: 6,
    multiplier: 1.6,
    costUpgrade: 600000,
    dailyTransferLimit: 1000000,
    transferFee: 0.07, // 7.0%
    dailyReward: 7000,
    roleId: '1441495056677867590'
  },
  {
    level: 7,
    multiplier: 1.7,
    costUpgrade: 720000,
    dailyTransferLimit: 1300000,
    transferFee: 0.065, // 6.5%
    dailyReward: 8000,
    roleId: '1441495051078471690'
  },
  {
    level: 8,
    multiplier: 1.8,
    costUpgrade: 850000,
    dailyTransferLimit: 1600000,
    transferFee: 0.06, // 6.0%
    dailyReward: 9000,
    roleId: '1441495045554573315'
  },
  {
    level: 9,
    multiplier: 1.9,
    costUpgrade: 1000000,
    dailyTransferLimit: 2000000,
    transferFee: 0.055, // 5.5%
    dailyReward: 10000,
    roleId: '1441495039166517491'
  },
  {
    level: 10,
    multiplier: 2.0,
    costUpgrade: 1200000,
    dailyTransferLimit: 2500000,
    transferFee: 0.05, // 5.0%
    dailyReward: 11000,
    roleId: '1441494996426555526'
  },
  {
    level: 11,
    multiplier: 2.1,
    costUpgrade: 1450000,
    dailyTransferLimit: 3000000,
    transferFee: 0.046, // 4.6%
    dailyReward: 12000,
    roleId: '1441494981994090506'
  },
  {
    level: 12,
    multiplier: 2.2,
    costUpgrade: 1750000,
    dailyTransferLimit: 3500000,
    transferFee: 0.042, // 4.2%
    dailyReward: 13000,
    roleId: '1441494971436765320'
  },
  {
    level: 13,
    multiplier: 2.3,
    costUpgrade: 2100000,
    dailyTransferLimit: 4200000,
    transferFee: 0.038, // 3.8%
    dailyReward: 14000,
    roleId: '1441494966332555326'
  },
  {
    level: 14,
    multiplier: 2.4,
    costUpgrade: 2500000,
    dailyTransferLimit: 5000000,
    transferFee: 0.034, // 3.4%
    dailyReward: 15000,
    roleId: '1441494960871444602'
  },
  {
    level: 15,
    multiplier: 2.5,
    costUpgrade: 2950000,
    dailyTransferLimit: 6000000,
    transferFee: 0.03, // 3.0%
    dailyReward: 16000,
    roleId: '1441494955871703060'
  },
  {
    level: 16,
    multiplier: 2.6,
    costUpgrade: 3450000,
    dailyTransferLimit: 7000000,
    transferFee: 0.026, // 2.6%
    dailyReward: 17000,
    roleId: '1441494950079365143'
  },
  {
    level: 17,
    multiplier: 2.7,
    costUpgrade: 4000000,
    dailyTransferLimit: 8000000,
    transferFee: 0.022, // 2.2%
    dailyReward: 18000,
    roleId: '1441494944236966068'
  },
  {
    level: 18,
    multiplier: 2.8,
    costUpgrade: 4600000,
    dailyTransferLimit: 9500000,
    transferFee: 0.018, // 1.8%
    dailyReward: 19000,
    roleId: '1441494936368185489'
  },
  {
    level: 19,
    multiplier: 2.9,
    costUpgrade: 5300000,
    dailyTransferLimit: 11000000,
    transferFee: 0.015, // 1.5%
    dailyReward: 20000,
    roleId: '1441494930743627776'
  },
  {
    level: 20,
    multiplier: 3.0,
    costUpgrade: 6100000,
    dailyTransferLimit: 13000000,
    transferFee: 0.012, // 1.2%
    dailyReward: 21000,
    roleId: '1441494924603293786'
  },
  {
    level: 21,
    multiplier: 3.2,
    costUpgrade: 7000000,
    dailyTransferLimit: 15000000,
    transferFee: 0.01, // 1.0%
    dailyReward: 22000,
    roleId: '1441494916873191465'
  },
  {
    level: 22,
    multiplier: 3.4,
    costUpgrade: 8000000,
    dailyTransferLimit: 18000000,
    transferFee: 0.009, // 0.9%
    dailyReward: 23000,
    roleId: '1441494910074359910'
  },
  {
    level: 23,
    multiplier: 3.6,
    costUpgrade: 9200000,
    dailyTransferLimit: 21000000,
    transferFee: 0.008, // 0.8%
    dailyReward: 24000,
    roleId: '1441494904869097677'
  },
  {
    level: 24,
    multiplier: 3.8,
    costUpgrade: 10500000,
    dailyTransferLimit: 24000000,
    transferFee: 0.007, // 0.7%
    dailyReward: 25000,
    roleId: '1441494898183508042'
  },
  {
    level: 25,
    multiplier: 4.0,
    costUpgrade: 12000000,
    dailyTransferLimit: 27000000,
    transferFee: 0.006, // 0.6%
    dailyReward: 26000,
    roleId: '1441494893410390116'
  },
  {
    level: 26,
    multiplier: 4.2,
    costUpgrade: 13700000,
    dailyTransferLimit: 30000000,
    transferFee: 0.005, // 0.5%
    dailyReward: 27000,
    roleId: '1441494886775001310'
  },
  {
    level: 27,
    multiplier: 4.4,
    costUpgrade: 15600000,
    dailyTransferLimit: 35000000,
    transferFee: 0.004, // 0.4%
    dailyReward: 28000,
    roleId: '1441494880810700810'
  },
  {
    level: 28,
    multiplier: 4.6,
    costUpgrade: 17800000,
    dailyTransferLimit: 40000000,
    transferFee: 0.003, // 0.3%
    dailyReward: 29000,
    roleId: '1441494875089670261'
  },
  {
    level: 29,
    multiplier: 4.8,
    costUpgrade: 20300000,
    dailyTransferLimit: 45000000,
    transferFee: 0.002, // 0.2%
    dailyReward: 30000,
    roleId: '1441494870308163807'
  },
  {
    level: 30,
    multiplier: 5.0,
    costUpgrade: 23000000,
    dailyTransferLimit: 50000000,
    transferFee: 0.0, // 0%
    dailyReward: 30000,
    roleId: '1441494864197058562'
  }
];

/**
 * Get VIP level data by level number
 * @param {number} level - VIP level (0-30)
 * @returns {Object|null} VIP level data or null if not found
 */
export function getVipLevel(level) {
  return VIP_LEVELS.find(vip => vip.level === level) || null;
}

/**
 * Get VIP level data by user VIP level
 * @param {number} userVipLevel - User's current VIP level
 * @returns {Object|null} VIP level data or null if not found
 */
export function getVipLevelByUserLevel(userVipLevel) {
  return getVipLevel(userVipLevel);
}

/**
 * Get next VIP level data
 * @param {number} currentLevel - Current VIP level
 * @returns {Object|null} Next VIP level data or null if max level
 */
export function getNextVipLevel(currentLevel) {
  return getVipLevel(currentLevel + 1);
}

/**
 * Check if user can upgrade to next VIP level
 * @param {number} currentLevel - Current VIP level
 * @returns {boolean} True if can upgrade, false if max level
 */
export function canUpgradeVip(currentLevel) {
  return currentLevel < 30;
}

/**
 * Get VIP levels available for upgrade from current level
 * @param {number} currentLevel - Current VIP level
 * @returns {Array} Array of VIP levels available for upgrade
 */
export function getAvailableVipUpgrades(currentLevel) {
  return VIP_LEVELS.filter(vip => vip.level > currentLevel);
}

/**
 * Get VIP levels for display including current level
 * @param {number} currentLevel - Current VIP level
 * @returns {Array} Array of VIP levels for display (current + upgrades)
 */
export function getVipLevelsForDisplay(currentLevel) {
  return VIP_LEVELS.filter(vip => vip.level >= currentLevel);
}
