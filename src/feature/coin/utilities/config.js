/**
 * Coin Utilities Feature Configuration
 * Constants for coin utilities operations
 */

import { EMBED_COLOR } from '../../../shared/constants/colors.js';
import { MIXXCOIN_EMOJI } from '../../../shared/constants/emojis.js';

export const UTILITIES_CONFIG = {
  // Timezone Configuration (for daily claims)
  TIMEZONE_OFFSET: 7, // Vietnam timezone (UTC+7)
  DAILY_RESET_HOUR: 0, // Reset daily limit at 00:00 (midnight)

  // Daily Reward Configuration
  // Rewards are now handled by VIP system

  // Leaderboard Configuration
  LEADERBOARD_PAGE_SIZE: 10,

  // UI/UX Configuration
  AUTO_CANCEL_TIMEOUT: 30000, // Auto-cancel timeout (30 seconds)

  // Colors - Common colors from shared constants
  COLORS: {
    ...EMBED_COLOR
  },

  // Emojis - From shared constants
  EMOJIS: {
    MIXX_COIN: MIXXCOIN_EMOJI
  }
};
