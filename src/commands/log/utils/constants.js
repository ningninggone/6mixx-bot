/**
 * Log Constants
 * All magic numbers and configuration values
 */

// ============================================
// ERROR CODES
// ============================================
export const ERROR_CODES = {
  PERMISSION_DENIED: 'PERMISSION_DENIED',
  CHANNEL_NOT_FOUND: 'CHANNEL_NOT_FOUND',
  INVALID_CHANNEL_TYPE: 'INVALID_CHANNEL_TYPE',
  INVALID_SUBCOMMAND: 'INVALID_SUBCOMMAND',
  SETUP_FAILED: 'SETUP_FAILED',
  SYSTEM_ERROR: 'SYSTEM_ERROR'
};

// ============================================
// VALID SUBCOMMANDS
// ============================================
export const VALID_SUBCOMMANDS = ['message', 'moderation'];

// ============================================
// CHANNEL TYPES
// ============================================
export const VALID_CHANNEL_TYPES = ['GuildText', 'GuildAnnouncement'];

// ============================================
// LOG ACTIONS
// ============================================
export const LOG_ACTIONS = {
  TIMEOUT: 'TIMEOUT',
  UNTIMEOUT: 'UNTIMEOUT',
  KICK: 'KICK',
  BAN: 'BAN',
  UNBAN: 'UNBAN'
};

