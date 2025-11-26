/**
 * VIP Feature Configuration
 * Constants for VIP upgrade operations
 */

import { EMBED_COLOR } from '../../../shared/constants/colors.js';

export const VIP_CONFIG = {
  // UI Configuration
  ITEMS_PER_PAGE: 5, // VIP levels per page

  // Transaction Configuration
  VIP_UPGRADE_TRANSACTION_TYPE: 'vip_upgrade',
  TRANSACTION_DESCRIPTION_FORMAT: 'VIP ${level}',

  // Auto-cancel timeout for confirmations
  AUTO_CANCEL_TIMEOUT: 30000,

  // Colors - Common colors from shared constants, VIP-specific colors here
  COLORS: {
    // Common colors (used across features)
    ...EMBED_COLOR,

    // VIP feature-specific colors
    VIP_GOLD: 0xFFD700
  }
};
