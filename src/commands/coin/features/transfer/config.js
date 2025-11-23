/**
 * Transfer Feature Configuration
 * Constants that may change in the future
 */

export const TRANSFER_CONFIG = {
  // Timezone Configuration
  TIMEZONE_OFFSET: 7, // Vietnam timezone (UTC+7)
  DAILY_RESET_HOUR: 0, // Reset daily limit at 00:00 (midnight)

  // Transfer Limits
  MIN_TRANSFER_AMOUNT: 10, // Minimum coins to transfer (matches COIN_CONFIG.MIN_TRANSFER_AMOUNT)

  // Database Configuration
  TRANSFER_TRANSACTION_TIMEOUT: 10000 // MongoDB transaction timeout (10 seconds)
};
