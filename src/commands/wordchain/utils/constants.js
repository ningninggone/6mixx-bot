/**
 * WordChain Constants
 * Central location for all magic numbers and constant values
 */

// ============================================
// TIMING CONSTANTS
// ============================================

/**
 * Delay for batching DB writes (ms)
 * Gom nhiều updates lại để giảm số lần write DB
 */
export const BATCH_DELAY = 1000;

/**
 * Delay trước khi xóa error messages (ms)
 * Cho user đủ thời gian đọc lỗi
 */
export const ERROR_MESSAGE_DELETE_DELAY = 1500;

/**
 * Delay trước khi xóa help messages (ms)
 */
export const HELP_MESSAGE_DELETE_DELAY = 2000;

// ============================================
// GAME LIMITS
// ============================================

/**
 * Số lần search tối đa cho mỗi player trong 1 game
 */
export const MAX_SEARCH_PER_GAME = 5;

/**
 * Số từ hiển thị tối đa khi search
 */
export const MAX_SEARCH_RESULTS_DISPLAY = 3;

/**
 * Số top players hiển thị khi game kết thúc
 */
export const TOP_PLAYERS_COUNT = 10;

/**
 * Số lần thử random từ bắt đầu trước khi fallback
 */
export const MAX_RANDOM_WORD_ATTEMPTS = 100;

// ============================================
// VALIDATION ERROR CODES
// ============================================

/**
 * Error codes cho validation failures
 * Dùng để identify loại lỗi và show message tương ứng
 */
export const VALIDATION_ERRORS = {
  SAME_PLAYER: 'SAME_PLAYER',
  WRONG_CHAR: 'WRONG_CHAR',
  NOT_IN_DICTIONARY: 'NOT_IN_DICTIONARY',
  ALREADY_USED: 'ALREADY_USED',
  GAME_NOT_FOUND: 'GAME_NOT_FOUND',
  INVALID_FORMAT: 'INVALID_FORMAT'
};

// ============================================
// GAME STATE CONSTANTS
// ============================================

/**
 * Game states
 */
export const GAME_STATES = {
  ACTIVE: 'ACTIVE',
  ENDED: 'ENDED'
};

// ============================================
// WORD VALIDATION
// ============================================

/**
 * Số từ required trong mỗi message
 */
export const REQUIRED_WORD_COUNT = 2;

// ============================================
// CHANNEL IDS
// ============================================

/**
 * Channel ID cho word suggestions
 */
export const WORD_SUGGESTION_CHANNEL_ID = '1435947171139686463';
