// Coin system configuration constants

export const COIN_CONFIG = {
  // Coin award settings
  COIN_AMOUNT: 1000, // Số coin thưởng mỗi lần chat
  COOLDOWN_MS: 0.5 * 60 * 1000, // Cooldown 2 phút giữa các lần thưởng coin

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
