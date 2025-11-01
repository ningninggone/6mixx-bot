/**
 * WordChain Game Configuration
 * All config values for the word chain game
 */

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

