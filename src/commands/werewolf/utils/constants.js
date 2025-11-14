/**
 * Werewolf Module Constants
 * Centralized constants for werewolf game system
 */

// ============================================
// PLAYER LIMITS
// ============================================
export const PLAYER_LIMITS = {
  MIN: 5,
  MAX: 20
};

// ============================================
// TIMING CONSTANTS (in milliseconds)
// ============================================
export const TIMING = {
  // Delays between actions
  ACTION_DELAY: 1000, // 1 second
  DEAD_ROLE_DELAY: 10000, // 10 seconds

  // Game transitions
  START_GAME_DELAY: 2000, // Delay before starting night
  PHASE_TRANSITION_DELAY: 3000, // Delay between phases

  // Error message auto-delete
  ERROR_MESSAGE_TIMEOUT: 5000, // 5 seconds
  SETUP_ERROR_TIMEOUT: 10000, // 10 seconds

  // Discussion countdown warnings
  DISCUSSION_WARNING_30S: 30,
  DISCUSSION_WARNING_10S: 10,

  // Check intervals
  STATUS_CHECK_INTERVAL: 1000 // Check every 1 second
};

// ============================================
// DEFAULT GAME SETTINGS (in seconds)
// ============================================
export const DEFAULT_SETTINGS = {
  discussionTime: 100, // Day discussion time
  votingTime: 30, // Voting time
  nightActionTime: 20, // Night action time
  wolvesDiscussionTime: 60 // Wolves discussion time
};

// ============================================
// ROLE IDS
// ============================================
export const ROLES = {
  VILLAGER: 'villager',
  GUARD: 'guard',
  SEER: 'seer',
  WEREWOLF: 'werewolf',
  SLEEP_WOLF: 'sleep_wolf',
  CURSE_WOLF: 'curse_wolf',
  WITCH: 'witch',
  HUNTER: 'hunter',
  MAYOR: 'mayor'
};

// ============================================
// GAME PHASES
// ============================================
export const PHASES = {
  LOBBY: 'lobby',
  NIGHT: 'night',
  DAY: 'day',
  VOTING: 'voting',
  ENDED: 'ended'
};

// ============================================
// GAME STATUSES
// ============================================
export const STATUSES = {
  WAITING: 'waiting',
  STARTING: 'starting',
  NIGHT: 'night',
  DAY: 'day',
  VOTING: 'voting',
  ENDED: 'ended'
};

// ============================================
// CHANNEL NAMES
// ============================================
export const CHANNEL_NAMES = {
  DISCUSSION_TEXT: 'thảo-luận',
  DISCUSSION_VOICE: 'Thảo Luận',
  GRAVEYARD: 'nghĩa-địa',
  WOLF_DEN: 'hang-sói',
  SEER: 'tiên-tri',
  GUARD: 'bảo-vệ',
  WITCH: 'phù-thủy',
  HUNTER: 'thợ-săn',
  SLEEP_WOLF: 'sói-gây-mê',
  CURSE_WOLF: 'sói-nguyền'
};

// ============================================
// BUTTON PREFIXES
// ============================================
export const BUTTON_PREFIXES = {
  JOIN: 'ww_join',
  LEAVE: 'ww_leave',
  START: 'ww_start',
  CANCEL: 'ww_cancel',
  GUARD: 'ww_guard',
  SEER: 'ww_seer',
  SLEEP_WOLF: 'ww_sleepwolf',
  WOLVES: 'ww_wolves',
  CURSE_WOLF: 'ww_cursewolf',
  WITCH_SAVE: 'ww_witch_save',
  WITCH_POISON: 'ww_witch_poison',
  HUNTER: 'ww_hunter',
  MAYOR_VOTE: 'ww_mayorvote',
  DAY_VOTE: 'ww_dayvote',
  MAYOR_DECIDE: 'ww_mayordecide',
  RESTART: 'ww_restart',
  CLEANUP: 'ww_cleanup'
};

// ============================================
// VOTE COUNTS
// ============================================
export const VOTE_COUNTS = {
  NORMAL_PLAYER: 1,
  MAYOR: 2
};

// ============================================
// WIN CONDITIONS
// ============================================
export const WIN_CONDITIONS = {
  VILLAGERS: 'villagers',
  WOLVES: 'wolves'
};

// ============================================
// ERROR CODES
// ============================================
export const ERROR_CODES = {
  NOT_FOUND: 'NOT_FOUND',
  INVALID_INPUT: 'INVALID_INPUT',
  PERMISSION_DENIED: 'PERMISSION_DENIED',
  SYSTEM_ERROR: 'SYSTEM_ERROR',
  GAME_IN_PROGRESS: 'GAME_IN_PROGRESS',
  INVALID_PHASE: 'INVALID_PHASE'
};
