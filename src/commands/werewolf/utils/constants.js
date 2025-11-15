/**
 * Werewolf Constants
 * Extracted constants and magic numbers
 */

// ============================================
// TIMING CONSTANTS (extracted from config)
// ============================================
export const TIMING = {
  // Action delays
  ACTION_DELAY: 1000, // 1 second delay between actions

  // Dead role simulation
  DEAD_ROLE_DELAY: 10000, // 10 seconds

  // Game transitions
  START_GAME_DELAY: 2000, // Delay before starting night after lobby
  PHASE_TRANSITION_DELAY: 3000, // Delay between phases

  // Error message auto-delete
  ERROR_MESSAGE_TIMEOUT: 5000, // 5 seconds
  SETUP_ERROR_TIMEOUT: 10000, // 10 seconds

  // Discussion countdown warnings
  DISCUSSION_WARNING_30S: 30, // Warn at 30s remaining
  DISCUSSION_WARNING_10S: 10, // Warn at 10s remaining

  // Check intervals
  STATUS_CHECK_INTERVAL: 1000 // Check every 1 second for countdown
};

// ============================================
// LIMITS (extracted from config)
// ============================================
export const LIMITS = {
  MIN_PLAYERS: 5,
  MAX_PLAYERS: 20
};

// ============================================
// ERROR CODES
// ============================================
export const ERROR_CODES = {
  // Game state errors
  GAME_NOT_FOUND: 'GAME_NOT_FOUND',
  GAME_NOT_WAITING: 'GAME_NOT_WAITING',
  NO_ACTIVE_GAME: 'NO_ACTIVE_GAME',

  // Player errors
  PLAYER_ALREADY_JOINED: 'PLAYER_ALREADY_JOINED',
  PLAYER_NOT_IN_LOBBY: 'PLAYER_NOT_IN_LOBBY',
  INVALID_VOTER: 'INVALID_VOTER',
  INVALID_VOTER_ROLE: 'INVALID_VOTER_ROLE',
  PLAYER_NOT_FOUND: 'PLAYER_NOT_FOUND',

  // Role errors
  INVALID_ROLE: 'INVALID_ROLE',
  ROLE_NOT_FOUND: 'ROLE_NOT_FOUND',
  CANNOT_CHECK_SELF: 'CANNOT_CHECK_SELF',
  CANNOT_PROTECT_SAME_TARGET: 'CANNOT_PROTECT_SAME_TARGET',
  CANNOT_MUTE_SAME_TARGET: 'CANNOT_MUTE_SAME_TARGET',
  CURSE_ALREADY_USED: 'CURSE_ALREADY_USED',
  SAVE_POTION_USED: 'SAVE_POTION_USED',
  POISON_POTION_USED: 'POISON_POTION_USED',

  // Target errors
  INVALID_TARGET: 'INVALID_TARGET',
  CANNOT_POISON_SELF: 'CANNOT_POISON_SELF',
  CANNOT_POISON_SAVED: 'CANNOT_POISON_SAVED',
  CANNOT_SAVE_CURSED: 'CANNOT_SAVE_CURSED',

  // Permission errors
  NOT_HOST: 'NOT_HOST',
  INVALID_GUARD: 'INVALID_GUARD',
  INVALID_SEER: 'INVALID_SEER',
  INVALID_SLEEP_WOLF: 'INVALID_SLEEP_WOLF',
  INVALID_WOLF: 'INVALID_WOLF',
  INVALID_CURSE_WOLF: 'INVALID_CURSE_WOLF',
  INVALID_WITCH: 'INVALID_WITCH',
  INVALID_HUNTER: 'INVALID_HUNTER',

  // System errors
  DATABASE_ERROR: 'DATABASE_ERROR',
  CHANNEL_CREATION_FAILED: 'CHANNEL_CREATION_FAILED',
  DM_SEND_FAILED: 'DM_SEND_FAILED',
  VALIDATION_FAILED: 'VALIDATION_FAILED'
};

// ============================================
// SUCCESS CODES
// ============================================
export const SUCCESS_CODES = {
  LOBBY_CREATED: 'LOBBY_CREATED',
  PLAYER_JOINED: 'PLAYER_JOINED',
  PLAYER_LEFT: 'PLAYER_LEFT',
  GAME_STARTED: 'GAME_STARTED',
  ACTION_EXECUTED: 'ACTION_EXECUTED',
  VOTE_CAST: 'VOTE_CAST',
  GAME_ENDED: 'GAME_ENDED'
};

// ============================================
// GAME PHASES
// ============================================
export const GAME_PHASES = {
  LOBBY: 'lobby',
  NIGHT: 'night',
  DAY: 'day',
  VOTING: 'voting',
  ENDED: 'ended'
};

// ============================================
// GAME STATUSES
// ============================================
export const GAME_STATUSES = {
  WAITING: 'waiting',
  STARTING: 'starting',
  NIGHT: 'night',
  DAY: 'day',
  VOTING: 'voting',
  ENDED: 'ended'
};

// ============================================
// WIN CONDITIONS
// ============================================
export const WIN_CONDITIONS = {
  VILLAGERS: 'villagers',
  WOLVES: 'werewolves'
};

// ============================================
// VOTE TYPES
// ============================================
export const VOTE_TYPES = {
  DAY_VOTE: 'day_vote',
  MAYOR_VOTE: 'mayor_vote',
  MAYOR_DECIDE: 'mayor_decide',
  WOLVES_VOTE: 'wolves_vote'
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
// ROLE CATEGORIES
// ============================================
export const ROLE_CATEGORIES = {
  VILLAGERS: 'villagers',
  WOLVES: 'werewolves',
  SPECIAL: 'special'
};
