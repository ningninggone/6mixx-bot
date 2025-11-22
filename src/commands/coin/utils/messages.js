/**
 * Common constants and generic error messages for Coin System
 * Chỉ chứa các hằng số dùng chung và lỗi generic không phụ thuộc vào command cụ thể
 */

export const COIN_MESSAGES = {
  // ============================================
  // COMMON ERROR MESSAGES (Generic errors không phụ thuộc vào user input)
  // ============================================
  COMMON_ERRORS: {
    UNKNOWN_ERROR: {
      title: 'Lỗi Không Xác Định',
      description: 'Bạn có thể thử lại hoặc liên hệ với Quản trị viên để được hỗ trợ.'
    },
    DATABASE_ERROR: {
      title: 'Lỗi Không Xác Định',
      description: 'Bạn có thể thử lại hoặc liên hệ với Quản trị viên để được hỗ trợ.'
    },
    SYSTEM_ERROR: {
      title: 'Lỗi Không Xác Định',
      description: 'Bạn có thể thử lại hoặc liên hệ với Quản trị viên để được hỗ trợ.'
    }
  },

  // ============================================
  // BUTTON LABELS (Common UI elements)
  // ============================================
  BUTTON_LABELS: {
    FIRST: '⏪ Đầu',
    PREV: '⬅️ Trước',
    NEXT: 'Tiếp ➡️',
    LAST: 'Cuối ⏩'
  },

  // ============================================
  // TRANSACTION LOG FILTERS (Common filters)
  // ============================================
  LOG_FILTERS: {
    ALL: 'Tất cả',
    INCOMING: 'Nhận vào',
    OUTGOING: 'Chuyển đi'
  }
};
