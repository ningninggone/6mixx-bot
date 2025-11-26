/**
 * Transfer Feature Configuration
 * Constants that may change in the future
 */

import { EMBED_COLOR } from '../../../shared/constants/colors.js';

export const TRANSFER_CONFIG = {
  // Timezone Configuration
  TIMEZONE_OFFSET: 7, // Vietnam timezone (UTC+7)
  DAILY_RESET_HOUR: 0, // Reset daily limit at 00:00 (midnight)

  // Database Configuration
  TRANSFER_TRANSACTION_TIMEOUT: 10000, // MongoDB transaction timeout (10 seconds)

  // UI/UX Configuration
  AUTO_CANCEL_TIMEOUT: 30000, // Auto-cancel timeout (30 seconds)

  // Colors - Common colors from shared constants
  COLORS: {
    ...EMBED_COLOR
  }
};
