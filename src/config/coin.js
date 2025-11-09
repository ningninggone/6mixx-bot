// Coin system configuration constants

export const COIN_CONFIG = {
  // Coin award settings
  COIN_AMOUNT_MIN: 200, // Số coin thưởng tối thiểu mỗi lần chat
  COIN_AMOUNT_MAX: 500, // Số coin thưởng tối đa mỗi lần chat
  COOLDOWN_MS: 2 * 60 * 1000, // Cooldown 2 phút giữa các lần thưởng coin

  // Transfer settings
  TRANSFER_FEE_PERCENT: 5, // Phí chuyển coin 5%

  // Leaderboard settings
  LEADERBOARD_PAGE_SIZE: 10, // Số users hiển thị mỗi trang

  // Emojis
  EMOJI_VNMIXX_COIN: '<:vnmixx_coin:1436212460431609927>',

  // Validation limits
  MIN_TRANSFER_AMOUNT: 10, // Số coin tối thiểu để transfer
  MAX_LEADERBOARD_PAGES: 50 // Giới hạn số trang leaderboard tối đa
};
