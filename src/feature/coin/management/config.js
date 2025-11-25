/**
 * Admin Coin Feature Configuration
 * Constants for add and remove operations
 */

export const ADD_CONFIG = {
  // Database Configuration
  ADD_TRANSACTION_TIMEOUT: 10000, // MongoDB transaction timeout (10 seconds)

  // Admin Permissions
  REQUIRED_PERMISSIONS: ['ADMINISTRATOR'] // Discord permissions required to use add command
};

export const REMOVE_CONFIG = {
  // Database Configuration
  REMOVE_TRANSACTION_TIMEOUT: 10000, // MongoDB transaction timeout (10 seconds)

  // Admin Permissions
  REQUIRED_PERMISSIONS: ['ADMINISTRATOR'] // Discord permissions required to use remove command
};
