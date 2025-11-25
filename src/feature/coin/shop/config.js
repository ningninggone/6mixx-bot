/**
 * Shop Feature Configuration
 * Constants for shop operations
 */

export const SHOP_CONFIG = {
  // UI Configuration
  PRODUCTS_PER_PAGE: 5, // Shop products per page
  CATEGORIES_PER_PAGE: 5, // Categories per page in navigation
  INVENTORY_ITEMS_PER_PAGE: 5, // Inventory items per page

  // Cache Configuration
  CACHE_TTL_MINUTES: 10, // Cache TTL
  CACHE_CLEANUP_INTERVAL_MINUTES: 5, // Cleanup interval

  // Navigation Configuration
  AUTO_CANCEL_TIMEOUT: 30000, // 30 seconds for confirmations

  // Transaction Types
  PURCHASE_TRANSACTION_TYPE: 'shop_purchase',
  TRANSACTION_DESCRIPTION_FORMAT: 'Mua ${productName} x${quantity}'
};
