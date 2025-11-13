/**
 * Stat Module Constants
 * Centralized constants for statistics system
 */

// ============================================
// CHANNEL TYPES
// ============================================
export const CHANNEL_TYPES = {
  MEMBER_STAT: 'member',
  ROLE_STAT: 'role'
};

// ============================================
// DISCORD TYPES
// ============================================
export const DISCORD_TYPES = {
  GUILD_CATEGORY: 4,
  GUILD_VOICE: 2
};

// ============================================
// UPDATE INTERVALS (for auto-update)
// ============================================
export const UPDATE_INTERVALS = {
  MIN_DELAY: 5 * 60 * 1000, // 5 minutes minimum between updates (Discord rate limit)
  BATCH_DELAY: 1000 // 1 second delay between batch updates
};

