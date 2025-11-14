/**
 * Greet Constants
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
export const VALID_SUBCOMMANDS = ['hello', 'goodbye'];

// ============================================
// CHANNEL TYPES
// ============================================
export const VALID_CHANNEL_TYPES = ['GuildText', 'GuildAnnouncement'];

// ============================================
// MESSAGE PLACEHOLDERS
// ============================================
export const PLACEHOLDERS = {
  TAG: '<tag>', // Replaced with user mention
  USER: '<user>', // Replaced with username
  SERVER: '<server>' // Replaced with server name
};

// ============================================
// DEFAULT MESSAGES
// ============================================
export const DEFAULT_MESSAGES = {
  HELLO: 'Chào mừng <tag> đến với server!',
  GOODBYE: '<tag> đã rời khỏi server.'
};

