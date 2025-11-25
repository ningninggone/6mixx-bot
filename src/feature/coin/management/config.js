/**
 * Admin Coin Feature Configuration
 * Constants for add and remove operations
 */

export const ADD_CONFIG = {
  // Database Configuration
  ADD_TRANSACTION_TIMEOUT: 10000, // MongoDB transaction timeout (10 seconds)

  // Add Limits
  MIN_ADD_AMOUNT: 1, // Minimum coins that can be added (1 coin)

  // Admin Permissions
  REQUIRED_PERMISSIONS: ['ADMINISTRATOR'] // Discord permissions required to use add command
};

export const REMOVE_CONFIG = {
  // Database Configuration
  REMOVE_TRANSACTION_TIMEOUT: 10000, // MongoDB transaction timeout (10 seconds)

  // Remove Limits
  MIN_REMOVE_AMOUNT: 1, // Minimum coins that can be removed (1 coin)

  // Admin Permissions
  REQUIRED_PERMISSIONS: ['ADMINISTRATOR'] // Discord permissions required to use remove command
};
