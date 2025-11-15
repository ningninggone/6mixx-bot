/**
 * Coin System Configuration
 *
 * Tất cả cấu hình cho hệ thống coin được tập trung tại đây.
 * Chỉnh sửa các giá trị này để tùy chỉnh cách thức hoạt động của hệ thống.
 *
 * Để lấy ID kênh/role: Bật Developer Mode trong Discord > Right-click > Copy ID
 */

export const COIN_CONFIG = {
  // ============================================
  // CHAT REWARD SETTINGS (Thưởng khi chat)
  // ============================================

  /**
   * Coin thưởng khi chat thông thường
   * Random từ MIN đến MAX mỗi lần chat
   */
  COIN_AMOUNT_MIN: 300, // Coin tối thiểu mỗi lần chat
  COIN_AMOUNT_MAX: 500, // Coin tối đa mỗi lần chat

  /**
   * Cooldown giữa các lần thưởng coin
   * Đơn vị: milliseconds (1 phút = 60,000 ms)
   */
  COOLDOWN_MS: 2 * 60 * 1000, // 2 phút

  /**
   * Kênh Premium (cấu hình trong array này)
   * Nhận thưởng random cao hơn kênh thường
   */
  PREMIUM_CHANNEL_IDS: [
    // Thêm ID các kênh premium vào đây
    // Ví dụ: '1401221639403864238'
    // Để trống [] nếu không có kênh premium
    '1401221639403864238', // xóm trộn
    '1399608832828772466' // mixx-lore
  ],
  PREMIUM_CHANNEL_MIN: 800, // Coin tối thiểu cho kênh premium
  PREMIUM_CHANNEL_MAX: 1000, // Coin tối đa cho kênh premium

  /**
   * Kênh Đặc Biệt (cấu hình trong array này)
   * Nhận thưởng cố định cao
   */
  SPECIAL_CHANNEL_BONUS: 1000, // Coin cố định cho kênh đặc biệt
  SPECIAL_CHANNEL_IDS: [
    // Thêm ID các kênh đặc biệt vào đây
    // Ví dụ: '1234567890123456789'
    // Để trống [] nếu không có kênh đặc biệt
    '1422812713247047771', // ảnh chụp
    '1422812790401273866', // tranh vẽ
    '1398866104172019732' // flex
  ],

  /**
   * Loại trừ kênh (không nhận coin khi chat)
   */
  EXCLUDED_CHANNEL_IDS: [
    // Thêm ID các kênh MUỐN LOẠI TRỪ vào đây
    // Ví dụ: '1234567890123456789'
    // Để trống [] nếu không loại trừ kênh nào
    '1398307381322191030', // wimo check
    '1425734104053452820', // spam bot
    '1432254570792484895' // nối từ
  ],

  // ============================================
  // TRANSFER SETTINGS (Chuyển coin)
  // ============================================

  /**
   * Phí chuyển coin (tính theo %)
   */
  TRANSFER_FEE_PERCENT: 5, // 5% phí chuyển coin

  /**
   * Số coin tối thiểu để chuyển
   */
  MIN_TRANSFER_AMOUNT: 10, // Tối thiểu 10 coin

  // ============================================
  // LEADERBOARD SETTINGS (Bảng xếp hạng)
  // ============================================

  /**
   * Số người hiển thị mỗi trang leaderboard
   */
  LEADERBOARD_PAGE_SIZE: 10,

  /**
   * Giới hạn số trang tối đa
   */
  MAX_LEADERBOARD_PAGES: 50,

  // ============================================
  // GAME REWARDS (Thưởng từ game)
  // ============================================

  /**
   * WordChain Game Rewards
   */
  WORDCHAIN_WORD_REWARD: 100, // Coin mỗi từ nối được
  WORDCHAIN_SEARCH_PENALTY: 100, // Coin phạt mỗi lần search
  WORDCHAIN_WINNER_BONUS: 1000, // Coin thưởng người thắng

  /**
   * Confession System Rewards
   */
  CONFESSION_APPROVE_REWARD: 5000, // Coin khi confession được duyệt

  // ============================================
  // TRANSACTION LOG SETTINGS (Lịch sử giao dịch)
  // ============================================

  /**
   * Số giao dịch hiển thị mỗi trang
   */
  TRANSACTION_LOG_PAGE_SIZE: 10,

  /**
   * Giới hạn số trang tối đa
   */
  MAX_TRANSACTION_PAGES: 1000,

  // ============================================
  // SYSTEM SETTINGS (Cài đặt hệ thống)
  // ============================================

  /**
   * Kênh thông báo nhận coin
   * Bot sẽ gửi thông báo vào kênh này khi ai đó nhận coin
   */
  COIN_NOTIFICATION_CHANNEL_ID: '1398307381322191030',

  /**
   * Emoji coin (custom emoji của server)
   */
  EMOJI_MIXX_COIN: '<a:mixx_coin:1437095176362397821>'
};
