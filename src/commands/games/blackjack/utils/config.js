/**
 * Cấu hình cho game Blackjack
 */

export const BLACKJACK_CONFIG = {
  // Số tiền cược tối thiểu
  MIN_BET: 1000,
  // Thời gian chờ hành động của người chơi (ms)
  ACTION_TIMEOUT: 30000, // 60 giây
  // Thời gian timeout cho lock (ms)
  LOCK_TIMEOUT: 5 * 60 * 1000, // 5 phút

  // ============================================
  // ĐIỂM SỐ GAME
  // ============================================

  // Điểm Blackjack (21 điểm)
  BLACKJACK_SCORE: 21,
  // Điểm tối thiểu của nhà cái - nhà cái rút bài đến khi đạt điểm này (>= 16)
  DEALER_MIN_SCORE: 16,
  // Ngưỡng điểm để áp dụng luật hòa (người chơi <= 15 và nhà cái > 21 → hòa)
  PUSH_SCORE_THRESHOLD: 15,

  // ============================================
  // SỐ LÁ BÀI
  // ============================================

  // Số lá bài ban đầu cho mỗi người chơi
  INITIAL_CARDS: 2,
  // Số lá bài để được phép nhân đôi cược
  DOUBLE_DOWN_CARDS: 2,

  // ============================================
  // GIÁ TRỊ LÁ BÀI
  // ============================================

  // Át có thể là 1 hoặc 11
  ACE_LOW_VALUE: 1,
  ACE_HIGH_VALUE: 11,
  // Giá trị của lá bài hình (J, Q, K)
  FACE_CARD_VALUE: 10,

  // ============================================
  // TỶ LỆ TRẢ THƯỞNG
  // ============================================

  PAYOUTS: {
    // Tỷ lệ thắng đặc biệt (Xì Bàn, Xì Lát)
    SPECIAL_WIN_MULTIPLIER: 2,
    // Tỷ lệ thắng thường
    NORMAL_WIN_MULTIPLIER: 1,
    // Tỷ lệ nhân đôi cược
    DOUBLE_DOWN_MULTIPLIER: 2
  }
};
