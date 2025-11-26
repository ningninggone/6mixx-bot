/**
 * Management Feature Configuration
 * Constants that may change in the future
 */

import { EMBED_COLOR } from '../../../shared/constants/colors.js';

export const MANAGEMENT_CONFIG = {
  // UI/UX Configuration
  AUTO_CANCEL_TIMEOUT: 30000, // Auto-cancel timeout (30 seconds)

  // Colors - Common colors from shared constants
  COLORS: {
    ...EMBED_COLOR
  }
};
