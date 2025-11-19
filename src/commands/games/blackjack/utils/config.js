/**
 * Cấu hình cho game Blackjack
 */

export const BLACKJACK_CONFIG = {
  // Số tiền cược tối thiểu
  MIN_BET: 1000,
  // Thời gian chờ hành động của người chơi (ms)
  ACTION_TIMEOUT: 60000, // 60 giây
  // Điểm tối thiểu của nhà cái - nhà cái rút bài đến khi đạt điểm này (> 15, tức >= 16)
  DEALER_MIN_SCORE: 16
};

