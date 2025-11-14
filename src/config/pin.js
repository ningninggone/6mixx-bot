/**
 * Pin Configuration
 * Re-exported from feature utils for backward compatibility
 * @deprecated Import from 'commands/pin' instead
 */

import { TIMING, LIMITS } from '../commands/pin/utils/constants.js';

export const PIN_CONFIG = {
  REFRESH_DELAY_MS: TIMING.REFRESH_DELAY,
  MAX_CONTENT_LENGTH: LIMITS.MAX_CONTENT_LENGTH,
  LIST_PREVIEW_LENGTH: LIMITS.LIST_PREVIEW_LENGTH,
  COMMAND_FEEDBACK_DELETE_MS: TIMING.COMMAND_FEEDBACK_DELETE
};
