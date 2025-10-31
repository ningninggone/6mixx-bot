/**
 * Cấu hình tập trung cho bot
 * Tất cả các constants và magic numbers được định nghĩa ở đây
 */

// ============================================
// WORDCHAIN GAME CONFIG
// ============================================

export const WORDCHAIN_CONFIG = {
  // Số lần tìm kiếm tối đa mỗi game cho mỗi người chơi
  MAX_SEARCH_PER_GAME: 5,

  // Số từ hiển thị tối đa khi search
  MAX_SEARCH_RESULTS_DISPLAY: 3,

  // Số người chơi hiển thị trong bảng xếp hạng khi game kết thúc
  TOP_PLAYERS_COUNT: 10,

  // Số lần thử random từ bắt đầu trước khi fallback
  MAX_RANDOM_WORD_ATTEMPTS: 100,

  // Thời gian xóa tin nhắn lỗi (ms)
  ERROR_MESSAGE_DELETE_DELAY: 1500,

  // Thời gian xóa tin nhắn lệnh help (ms)
  HELP_MESSAGE_DELETE_DELAY: 2000,
};

// ============================================
// ADMIN COMMANDS CONFIG
// ============================================

export const ADMIN_CONFIG = {
  // Thời gian tự động xóa tin nhắn thông báo clear (ms)
  CLEAR_INFO_MESSAGE_DELAY: 3000,
};

// ============================================
// EMBED COLORS
// ============================================

export const EMBED_COLORS = {
  SUCCESS: '#00FF99',
  ERROR: '#FF0000',
  WARNING: '#FFD700',
  INFO: '#00D9FF',
  GAME_END: '#FFD700',
};

// ============================================
// CUSTOM EMOJIS
// ============================================

export const EMOJIS = {
  BLUE_TICK: '<:blue_tick:1432226529131233383>',
  RED_TICK: '<:red_tick:1432226447455551571>',
};

export const DEFAULT_PREFIX = '.';
