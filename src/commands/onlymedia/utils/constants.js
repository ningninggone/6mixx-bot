/**
 * OnlyMedia Constants
 * All magic numbers and configuration values
 */

// ============================================
// TIMING CONSTANTS
// ============================================
export const TIMING = {
  DELETE_WARNING_DELAY: 5000 // 5 seconds to delete warning message
};

// ============================================
// ERROR CODES
// ============================================
export const ERROR_CODES = {
  PERMISSION_DENIED: 'PERMISSION_DENIED',
  MISSING_CHANNELS: 'MISSING_CHANNELS',
  INVALID_CHANNELS: 'INVALID_CHANNELS',
  MISSING_BOT_PERMISSIONS: 'MISSING_BOT_PERMISSIONS',
  NOT_FOUND: 'NOT_FOUND',
  ADD_FAILED: 'ADD_FAILED',
  REMOVE_FAILED: 'REMOVE_FAILED',
  SYSTEM_ERROR: 'SYSTEM_ERROR'
};

// ============================================
// CHANNEL TYPES
// ============================================
export const VALID_CHANNEL_TYPES = ['GuildText', 'GuildAnnouncement'];

// ============================================
// REQUIRED BOT PERMISSIONS
// ============================================
export const REQUIRED_PERMISSIONS = ['ManageMessages', 'SendMessages', 'ViewChannel'];

