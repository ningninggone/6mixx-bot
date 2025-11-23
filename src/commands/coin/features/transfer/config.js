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
  MAX_DAILY_TRANSFER_COUNT: 50, // Maximum number of transfers per day per user

  // Fee Configuration
  BASE_TRANSFER_FEE_RATE: 0.08, // 8% base transfer fee (can be overridden by VIP)

  // Time Configuration (in milliseconds)
  DAILY_RESET_CHECK_INTERVAL: 60 * 1000, // Check for daily reset every minute (for background tasks if needed)

  // UI Configuration
  COIN_EMOJI: '💰', // Default coin emoji for formatting

  // Database Configuration
  TRANSFER_TRANSACTION_TIMEOUT: 10000, // MongoDB transaction timeout (10 seconds)

  // Error Messages (can be moved to messages.js later if needed)
  ERRORS: {
    INSUFFICIENT_BALANCE: 'Không đủ coin',
    DAILY_LIMIT_EXCEEDED: 'Vượt hạn mức chuyển tiền',
    MINIMUM_AMOUNT: 'Số lượng quá ít',
    SELF_TRANSFER: 'Không thể tự chuyển cho mình',
    INVALID_AMOUNT: 'Số lượng không hợp lệ',
    DATABASE_ERROR: 'Lỗi cơ sở dữ liệu'
  }
};

/**
 * Calculate timezone offset in milliseconds
 */
export function getTimezoneOffsetMs() {
  return TRANSFER_CONFIG.TIMEZONE_OFFSET * 60 * 60 * 1000;
}

/**
 * Get current date in configured timezone
 */
export function getCurrentDateInTimezone() {
  return new Date(Date.now() + getTimezoneOffsetMs()).toISOString().split('T')[0];
}

/**
 * Check if it's time for daily reset
 */
export function isDailyResetTime() {
  const now = new Date(Date.now() + getTimezoneOffsetMs());
  return now.getHours() === TRANSFER_CONFIG.DAILY_RESET_HOUR && now.getMinutes() === 0;
}
