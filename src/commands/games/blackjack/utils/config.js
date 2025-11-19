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
  },

  // ============================================
  // THUMBNAILS
  // ============================================

  // Thumbnail URLs cho các trạng thái game
  THUMBNAILS: {
    // Thumbnail màn hình xác nhận
    CONFIRMATION:
      'https://media4.giphy.com/media/v1.Y2lkPTc5MGI3NjExaHY5YWIyMHN0YTA3b3BzbXp0ZmIyNHcweW80dGF2aTKBM2Af9KHdAbE7JUAS8Mno1TZvNsq6o6CnaWZfYnlfaWQmY3Q9Zw/k4Q5Jx4gRC23nBUa72/giphy.gif',
    // Thumbnail khi đang chia bài
    DEALING:
      'https://media2.giphy.com/media/v1.Y2lkPTc5MGI3NjExYWFmbW5lanp4OWliM2s0OTKBM2Af9KHdAbE7JUAS8Mno1TZvNsq6o6ClcD12MV9pbnRlcm5hbF9naWZfYnlfaWQmY3Q9Zw/0KiC2Cb6e6U3ihd8YE/giphy.gif',
    // Thumbnail lượt người chơi
    PLAYER_TURN:
      'https://media1.giphy.com/media/v1.Y2lkPTc5MGI3NjExYWFmbW5lanp4OWliM2s0OTKBM2Af9KHdAbE7JUAS8Mno1TZvNsq6o6ClcD12MV9pbnRlcm5hbF9naWZfYnlfaWQmY3Q9Zw/0KiC2Cb6e6U3ihd8YE/giphy.gif',
    // Thumbnail lượt nhà cái
    DEALER_TURN:
      'https://media2.giphy.com/media/v1.Y2lkPTc5MGI3NjExYWFmbW5lanp4OWliM2s0OTKBM2Af9KHdAbE7JUAS8Mno1TZvNsq6o6ClcD12MV9pbnRlcm5hbF9naWZfYnlfaWQmY3Q9Zw/0KiC2Cb6e6U3ihd8YE/giphy.gif',
    // Thumbnail khi thắng (giống baucua)
    WIN: 'https://media1.giphy.com/media/v1.Y2lkPTKBM2Af9KHdAbE7JUAS8Mno1TZvNsq6o6C0bnpjMHFuZG5xaTKBM2Af9KHdAbE7JUAS8Mno1TZvNsq6o6ChbF9naWZfYnlfaWQmY3Q9Zw/Ua8PsXszOAToBDlzLU/giphy.gif',
    // Thumbnail khi thua (giống baucua)
    LOSE: 'https://media0.giphy.com/media/v1.Y2lkPTKBM2Af9KHdAbE7JUAS8Mno1TZvNsq6o6CtOTVpdW9jc3BlaGo5NDV0NnR6ZHptcCZlcD12MV9pbnRlcm5hbF9naWZfYnlfaWQmY3Q9Zw/lgrZbtfFncDdVufkec/giphy.gif',
    // Thumbnail khi hòa
    PUSH: 'https://media2.giphy.com/media/v1.Y2lkPTc5MGI3NjExYWFmbW5lanp4OWliM2s0OTKBM2Af9KHdAbE7JUAS8Mno1TZvNsq6o6ClcD12MV9pbnRlcm5hbF9naWZfYnlfaWQmY3Q9Zw/0KiC2Cb6e6U3ihd8YE/giphy.gif'
  },

  // ============================================
  // ANIMATION DELAYS
  // ============================================

  // Delay giữa các lá bài khi chia bài (ms)
  DEALING_DELAY_MS: 800,
  // Thời gian timeout cho confirmation screen (ms)
  CONFIRMATION_TIMEOUT: 30000 // 30 giây
};
