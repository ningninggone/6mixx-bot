/**
 * TempVoice Module Constants
 * Centralized constants for temporary voice channel system
 */

// ============================================
// CHANNEL NAMING
// ============================================
export const CHANNEL_NAME = {
  DEFAULT_PREFIX: '🔊 ' // Default prefix for temp voice channels
};

// ============================================
// CHANNEL LIMITS
// ============================================
export const LIMITS = {
  MAX_NAME_LENGTH: 96,
  MIN_USER_LIMIT: 0,
  MAX_USER_LIMIT: 99
};

// ============================================
// TIMING CONSTANTS
// ============================================
export const TIMING = {
  DELETE_GRACE_MS: 1000 // Delete immediately when channel is empty
};

// ============================================
// DISCORD CHANNEL TYPES
// ============================================
export const DISCORD_TYPES = {
  GUILD_CATEGORY: 4, // Discord ChannelType for categories
  GUILD_VOICE: 2 // Discord ChannelType for voice channels
};
