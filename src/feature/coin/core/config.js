export const COIN_CONFIG = {
  // Coin reward amounts for chat messages
  COIN_AMOUNT_MIN: 800,
  COIN_AMOUNT_MAX: 1000,
  COOLDOWN_MS: 2 * 60 * 1000,

  // Premium channels: higher reward range
  PREMIUM_CHANNEL_IDS: [
    '1401221639403864238' // xóm trộn
    // '1399608832828772466' // mixx-lore
  ],
  PREMIUM_CHANNEL_MIN: 1000,
  PREMIUM_CHANNEL_MAX: 2000,

  // Special channels: fixed bonus
  SPECIAL_CHANNEL_BONUS: 5000,
  SPECIAL_CHANNEL_IDS: [
    '1422812713247047771', // ảnh chụp
    '1422812790401273866', // tranh vẽ
    '1398866104172019732' // flex
  ],

  // Excluded channels: no rewards
  EXCLUDED_CHANNEL_IDS: [
    '1398307381322191030', // wimo check
    '1425734104053452820', // spam bot
    '1432254570792484895' // nối từ
  ]
};
