// Coin system configuration constants

export const COIN_CONFIG = {
  // Coin award settings
  COIN_AMOUNT_MIN: 200, // Số coin thưởng tối thiểu mỗi lần chat
  COIN_AMOUNT_MAX: 500, // Số coin thưởng tối đa mỗi lần chat
  SPECIAL_CHANNEL_BONUS: 1000, // Coin thưởng cho kênh đặc biệt
  PREMIUM_CHANNEL_ID: '1401221639403864238', // Kênh premium với random thưởng lớn
  PREMIUM_CHANNEL_MIN: 800, // Số coin thưởng tối thiểu cho kênh premium
  PREMIUM_CHANNEL_MAX: 1000, // Số coin thưởng tối đa cho kênh premium
  COOLDOWN_MS: 2 * 60 * 1000, // Cooldown 2 phút giữa các lần thưởng coin

  // Transfer settings
  TRANSFER_FEE_PERCENT: 5, // Phí chuyển coin 5%
  MIN_TRANSFER_AMOUNT: 10, // Số coin tối thiểu để transfer

  // Leaderboard settings
  LEADERBOARD_PAGE_SIZE: 10, // Số users hiển thị mỗi trang
  MAX_LEADERBOARD_PAGES: 50, // Giới hạn số trang leaderboard tối đa

  // WordChain settings
  WORDCHAIN_WORD_REWARD: 100, // Coin thưởng mỗi từ nối được
  WORDCHAIN_SEARCH_PENALTY: 100, // Coin phạt mỗi lần search
  WORDCHAIN_WINNER_BONUS: 1000, // Coin thưởng cho người thắng

  // Confession settings
  CONFESSION_APPROVE_REWARD: 5000, // Coin thưởng khi confession được duyệt

  // Transaction log settings
  TRANSACTION_LOG_PAGE_SIZE: 10, // Số transactions mỗi trang
  MAX_TRANSACTION_PAGES: 1000, // Giới hạn số trang transaction tối đa

  // Notification settings
  COIN_NOTIFICATION_CHANNEL_ID: '1398307381322191030', // Kênh thông báo nhận coin

  // Emojis
  EMOJI_VNMIXX_COIN: '<a:mixx_coin:1437095176362397821>'
};
