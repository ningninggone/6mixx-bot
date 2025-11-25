/**
 * VIP Feature Configuration
 * Constants for VIP upgrade operations
 */

export const VIP_CONFIG = {
  // UI Configuration
  ITEMS_PER_PAGE: 5, // VIP levels per page

  // Transaction Configuration
  VIP_UPGRADE_TRANSACTION_TYPE: 'vip_upgrade',
  TRANSACTION_DESCRIPTION_FORMAT: 'VIP ${level}',

  // Auto-cancel timeout for confirmations
  AUTO_CANCEL_TIMEOUT: 30000
};
