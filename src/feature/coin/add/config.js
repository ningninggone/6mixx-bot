/**
 * Add Coin Feature Configuration
 * Constants that may change in the future
 */

export const ADD_CONFIG = {
  // Database Configuration
  ADD_TRANSACTION_TIMEOUT: 10000, // MongoDB transaction timeout (10 seconds)

  // Add Limits
  MAX_ADD_AMOUNT: 10000000, // Maximum coins that can be added in one operation (10M)
  MIN_ADD_AMOUNT: 1, // Minimum coins that can be added (1 coin)

  // Admin Permissions
  REQUIRED_PERMISSIONS: ['ADMINISTRATOR'] // Discord permissions required to use add command
};
