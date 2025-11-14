/**
 * Shop data - Album catalog and role mapping
 */

export const SHOP_DATA = {
  // Danh sách album có thể mua
  albums: [
    {
      id: 'NMXX_ADM_22',
      name: 'AD MARE',
      value: 240000,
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
      value: 320000,
      emoji: '<:NMXX_EXP_23:1438132196962471997>'
    },
    {
      id: 'NMXX_MSD_23',
      name: "A Midsummer NMIXX's Dream",
      value: 280000,
      emoji: '<:NMXX_MSD_23:1438132292701786153>'
    },
    {
      id: 'NMXX_BRK_24',
      name: 'Fe3O4: BREAK',
      value: 400000,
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
      value: 700000,
      emoji: '<:NMXX_BLV_25:1438132678401724416>'
    }
  ]
};

/**
 * Role mapping dựa vào số lượng album user sở hữu
 * Key: Số lượng album
 * Value: Role ID tương ứng
 */
export const ROLE_MAPPING = {
  0: '1438830057626931240',
  1: '1438833148224995368',
  2: '1438833145930584115',
  3: '1438833144844517476',
  4: '1438833142487318589',
  5: '1438833142046789753',
  6: '1438833141153267853',
  7: '1438833138808655935',
  8: '1438833138410328115'
};
