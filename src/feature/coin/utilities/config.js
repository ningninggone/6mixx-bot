/**
 * Coin Utilities Feature Configuration
 * Constants for coin utilities operations
 */

import { EMBED_COLOR } from '../../../shared/constants/colors.js';

export const UTILITIES_CONFIG = {
  // Timezone Configuration (for daily claims)
  TIMEZONE_OFFSET: 7, // Vietnam timezone (UTC+7)
  DAILY_RESET_HOUR: 0, // Reset daily limit at 00:00 (midnight)

  // Daily Reward Configuration
  DAILY_BASE_REWARD: 100,
  DAILY_STREAK_MULTIPLIER: 1.1, // 10% bonus per day
  DAILY_MAX_STREAK: 30, // Max streak days

  // UI/UX Configuration
  AUTO_CANCEL_TIMEOUT: 30000, // Auto-cancel timeout (30 seconds)

  // Colors - Common colors from shared constants
  COLORS: {
    ...EMBED_COLOR
  }
};
