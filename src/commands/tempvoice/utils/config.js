/**
 * TempVoice Module Configuration
 * Tập trung các hằng số và cấu hình cho hệ thống kênh thoại tạm
 */

// ============================================
// GIỚI HẠN KÊNH
// ============================================
export const LIMITS = {
  MAX_NAME_LENGTH: 96, // Độ dài tối đa của tên kênh
  MIN_USER_LIMIT: 0, // Giới hạn người tối thiểu (0 = không giới hạn)
  MAX_USER_LIMIT: 99 // Giới hạn người tối đa
};

// ============================================
// HẰNG SỐ THỜI GIAN
// ============================================
export const TIMING = {
  DELETE_GRACE_MS: 1000 // Thời gian chờ trước khi xóa kênh khi rỗng (milliseconds)
};

// ============================================
// LOẠI KÊNH DISCORD
// ============================================
export const DISCORD_TYPES = {
  GUILD_CATEGORY: 4, // Loại kênh Category trong Discord
  GUILD_VOICE: 2 // Loại kênh Voice trong Discord
};

// ============================================
// BÍ DANH CẤU HÌNH (để tương thích ngược)
// ============================================
export const TEMPVOICE_CONFIG = {
  MAX_NAME_LENGTH: LIMITS.MAX_NAME_LENGTH,
  MIN_LIMIT: LIMITS.MIN_USER_LIMIT,
  MAX_LIMIT: LIMITS.MAX_USER_LIMIT,
  DELETE_GRACE_MS: TIMING.DELETE_GRACE_MS
};
