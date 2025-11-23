/**
 * VIP System Data & Functions for Transfer Feature
 * Contains only VIP data needed for coin transfers
 */

/**
 * VIP System Data
 * Hardcoded VIP levels and configurations for transfers
 */
export const VIP_LEVELS = [
  {
    level: 0,
    dailyTransferLimit: 100000,
    transferFee: 0.1 // 10%
  },
  {
    level: 1,
    dailyTransferLimit: 200000,
    transferFee: 0.095 // 9.5%
  },
  {
    level: 2,
    dailyTransferLimit: 300000,
    transferFee: 0.09 // 9.0%
  },
  {
    level: 3,
    dailyTransferLimit: 400000,
    transferFee: 0.085 // 8.5%
  },
  {
    level: 4,
    dailyTransferLimit: 600000,
    transferFee: 0.08 // 8.0%
  },
  {
    level: 5,
    dailyTransferLimit: 800000,
    transferFee: 0.075 // 7.5%
  },
  {
    level: 6,
    dailyTransferLimit: 1000000,
    transferFee: 0.07 // 7.0%
  },
  {
    level: 7,
    dailyTransferLimit: 1300000,
    transferFee: 0.065 // 6.5%
  },
  {
    level: 8,
    dailyTransferLimit: 1600000,
    transferFee: 0.06 // 6.0%
  },
  {
    level: 9,
    dailyTransferLimit: 2000000,
    transferFee: 0.055 // 5.5%
  },
  {
    level: 10,
    dailyTransferLimit: 2500000,
    transferFee: 0.05 // 5.0%
  },
  {
    level: 11,
    dailyTransferLimit: 3000000,
    transferFee: 0.046 // 4.6%
  },
  {
    level: 12,
    dailyTransferLimit: 3500000,
    transferFee: 0.042 // 4.2%
  },
  {
    level: 13,
    dailyTransferLimit: 4200000,
    transferFee: 0.038 // 3.8%
  },
  {
    level: 14,
    dailyTransferLimit: 5000000,
    transferFee: 0.034 // 3.4%
  },
  {
    level: 15,
    dailyTransferLimit: 6000000,
    transferFee: 0.03 // 3.0%
  },
  {
    level: 16,
    dailyTransferLimit: 7000000,
    transferFee: 0.026 // 2.6%
  },
  {
    level: 17,
    dailyTransferLimit: 8000000,
    transferFee: 0.022 // 2.2%
  },
  {
    level: 18,
    dailyTransferLimit: 9500000,
    transferFee: 0.018 // 1.8%
  },
  {
    level: 19,
    dailyTransferLimit: 11000000,
    transferFee: 0.015 // 1.5%
  },
  {
    level: 20,
    dailyTransferLimit: 13000000,
    transferFee: 0.012 // 1.2%
  },
  {
    level: 21,
    dailyTransferLimit: 15000000,
    transferFee: 0.01 // 1.0%
  },
  {
    level: 22,
    dailyTransferLimit: 18000000,
    transferFee: 0.009 // 0.9%
  },
  {
    level: 23,
    dailyTransferLimit: 21000000,
    transferFee: 0.008 // 0.8%
  },
  {
    level: 24,
    dailyTransferLimit: 24000000,
    transferFee: 0.007 // 0.7%
  },
  {
    level: 25,
    dailyTransferLimit: 27000000,
    transferFee: 0.006 // 0.6%
  },
  {
    level: 26,
    dailyTransferLimit: 30000000,
    transferFee: 0.005 // 0.5%
  },
  {
    level: 27,
    dailyTransferLimit: 35000000,
    transferFee: 0.004 // 0.4%
  },
  {
    level: 28,
    dailyTransferLimit: 40000000,
    transferFee: 0.003 // 0.3%
  },
  {
    level: 29,
    dailyTransferLimit: 45000000,
    transferFee: 0.002 // 0.2%
  },
  {
    level: 30,
    dailyTransferLimit: 50000000,
    transferFee: 0.0 // 0%
  }
];

/**
 * Get VIP level data by user VIP level
 * @param {number} userVipLevel - User's current VIP level
 * @returns {Object|null} VIP level data or null if not found
 */
export function getVipLevelByUserLevel(userVipLevel) {
  return VIP_LEVELS.find(vip => vip.level === userVipLevel) || null;
}
