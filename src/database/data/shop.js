/**
 * Shop data - Album catalog and role mapping
 */

import { COIN_CONFIG } from '../../commands/coin/utils/config.js';

export const SHOP_DATA = {
  // Danh sách album có thể mua
  albums: [
    {
      id: 'NMXX_ADM_22',
      name: 'AD MARE',
      value: 100000,
      emoji: '<:NMXX_ADM_22:1438131867881832539>'
    },
    {
      id: 'NMXX_ENT_22',
      name: 'ENTWURF',
      value: 250000,
      emoji: '<:NMXX_ENT_22:1438132028469149819>'
    },
    {
      id: 'NMXX_EXP_23',
      name: 'expérgo',
      value: 350000,
      emoji: '<:NMXX_EXP_23:1438132196962471997>'
    },
    {
      id: 'NMXX_MSD_23',
      name: "A Midsummer NMIXX's Dream",
      value: 260000,
      emoji: '<:NMXX_MSD_23:1438132292701786153>'
    },
    {
      id: 'NMXX_BRK_24',
      name: 'Fe3O4: BREAK',
      value: 420000,
      emoji: '<:NMXX_BRK_24:1438132389107990590>'
    },
    {
      id: 'NMXX_FWD_24',
      name: 'Fe3O4: FORWARD',
      value: 580000,
      emoji: '<:NMXX_FWD_24:1438132590191185960>'
    },
    {
      id: 'NMXX_STO_25',
      name: 'Fe3O4: STICK OUT',
      value: 450000,
      emoji: '<:NMXX_STO_25:1438132479751094314>'
    },
    {
      id: 'NMXX_BLV_25',
      name: 'Blue Valentine',
      value: 900000,
      emoji: '<:NMXX_BLV_25:1438132678401724416>'
    }
  ]
};

/**
 * Coin multiplier upgrade packages
 * Key: Percentage increase
 * Value: Package config
 */
export const UPGRADE_PACKAGES = {
  10: {
    id: 'UPGRADE_10',
    name: `Cộng Thêm 10% ${COIN_CONFIG.EMOJI_MIXX_COIN}`,
    multiplier: 1.1,
    cost: 200000
  },
  20: {
    id: 'UPGRADE_20',
    name: `Cộng Thêm 20% ${COIN_CONFIG.EMOJI_MIXX_COIN}`,
    multiplier: 1.2,
    cost: 400000
  },
  30: {
    id: 'UPGRADE_30',
    name: `Cộng Thêm 30% ${COIN_CONFIG.EMOJI_MIXX_COIN}`,
    multiplier: 1.3,
    cost: 600000
  },
  40: {
    id: 'UPGRADE_40',
    name: `Cộng Thêm 40% ${COIN_CONFIG.EMOJI_MIXX_COIN}`,
    multiplier: 1.4,
    cost: 800000
  },
  50: {
    id: 'UPGRADE_50',
    name: `Cộng Thêm 50% ${COIN_CONFIG.EMOJI_MIXX_COIN}`,
    multiplier: 1.5,
    cost: 1000000
  },
  60: {
    id: 'UPGRADE_60',
    name: `Cộng Thêm 60% ${COIN_CONFIG.EMOJI_MIXX_COIN}`,
    multiplier: 1.6,
    cost: 1200000
  },
  70: {
    id: 'UPGRADE_70',
    name: `Cộng Thêm 70% ${COIN_CONFIG.EMOJI_MIXX_COIN}`,
    multiplier: 1.7,
    cost: 1400000
  },
  80: {
    id: 'UPGRADE_80',
    name: `Cộng Thêm 80% ${COIN_CONFIG.EMOJI_MIXX_COIN}`,
    multiplier: 1.8,
    cost: 1600000
  },
  90: {
    id: 'UPGRADE_90',
    name: `Cộng Thêm 90% ${COIN_CONFIG.EMOJI_MIXX_COIN}`,
    multiplier: 1.9,
    cost: 1800000
  },
  100: {
    id: 'UPGRADE_100',
    name: `Cộng Thêm 100% ${COIN_CONFIG.EMOJI_MIXX_COIN}`,
    multiplier: 2.0,
    cost: 2000000
  },
  110: {
    id: 'UPGRADE_110',
    name: `Cộng Thêm 110% ${COIN_CONFIG.EMOJI_MIXX_COIN}`,
    multiplier: 2.1,
    cost: 2300000
  },
  120: {
    id: 'UPGRADE_120',
    name: `Cộng Thêm 120% ${COIN_CONFIG.EMOJI_MIXX_COIN}`,
    multiplier: 2.2,
    cost: 2600000
  },
  130: {
    id: 'UPGRADE_130',
    name: `Cộng Thêm 130% ${COIN_CONFIG.EMOJI_MIXX_COIN}`,
    multiplier: 2.3,
    cost: 2900000
  },
  140: {
    id: 'UPGRADE_140',
    name: `Cộng Thêm 140% ${COIN_CONFIG.EMOJI_MIXX_COIN}`,
    multiplier: 2.4,
    cost: 3200000
  },
  150: {
    id: 'UPGRADE_150',
    name: `Cộng Thêm 150% ${COIN_CONFIG.EMOJI_MIXX_COIN}`,
    multiplier: 2.5,
    cost: 3500000
  },
  160: {
    id: 'UPGRADE_160',
    name: `Cộng Thêm 160% ${COIN_CONFIG.EMOJI_MIXX_COIN}`,
    multiplier: 2.6,
    cost: 3800000
  },
  170: {
    id: 'UPGRADE_170',
    name: `Cộng Thêm 170% ${COIN_CONFIG.EMOJI_MIXX_COIN}`,
    multiplier: 2.7,
    cost: 4100000
  },
  180: {
    id: 'UPGRADE_180',
    name: `Cộng Thêm 180% ${COIN_CONFIG.EMOJI_MIXX_COIN}`,
    multiplier: 2.8,
    cost: 4400000
  },
  190: {
    id: 'UPGRADE_190',
    name: `Cộng Thêm 190% ${COIN_CONFIG.EMOJI_MIXX_COIN}`,
    multiplier: 2.9,
    cost: 4700000
  },
  200: {
    id: 'UPGRADE_200',
    name: `Cộng Thêm 200% ${COIN_CONFIG.EMOJI_MIXX_COIN}`,
    multiplier: 3.0,
    cost: 5000000
  }
};

/**
 * Role mapping dựa vào số lượng album user sở hữu
 * Key: Số lượng album
 * Value: Role ID tương ứng
 */
export const ROLE_MAPPING = {
  1: '1439645465766396055',
  2: '1438833148224995368',
  3: '1438833145930584115',
  4: '1438833144844517476',
  5: '1438833142487318589',
  6: '1438833142046789753',
  7: '1438833141153267853',
  8: '1438833138808655935'
};
