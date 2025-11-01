/**
 * Constants cho Confession System
 * Centralized constants để tránh magic strings/numbers và code duplication
 */

// ============================================
// CONFESSION STATUS
// ============================================
export const CONFESSION_STATUS = {
  PENDING: 'pending',
  APPROVED: 'approved',
  REJECTED: 'rejected',
  DELETED: 'deleted',
};

// ============================================
// STATUS MAPPING (Vietnamese text)
// ============================================
export const STATUS_TEXT_MAP = {
  [CONFESSION_STATUS.PENDING]: 'Chờ duyệt',
  [CONFESSION_STATUS.APPROVED]: 'Đã duyệt',
  [CONFESSION_STATUS.REJECTED]: 'Từ chối',
  [CONFESSION_STATUS.DELETED]: 'Đã xóa',
};

// ============================================
// STATUS EMOJI MAPPING
// ============================================
export const STATUS_EMOJI_MAP = {
  [CONFESSION_STATUS.APPROVED]: '✅',
  [CONFESSION_STATUS.REJECTED]: '❌',
  [CONFESSION_STATUS.DELETED]: '🗑️',
  [CONFESSION_STATUS.PENDING]: '⏳',
};

/**
 * Get Vietnamese text cho status
 * @param {string} status - Confession status
 * @returns {string} Vietnamese text
 */
export function getStatusText(status) {
  return STATUS_TEXT_MAP[status] || status;
}

/**
 * Get emoji cho status
 * @param {string} status - Confession status
 * @returns {string} Emoji string
 */
export function getStatusEmoji(status) {
  return STATUS_EMOJI_MAP[status] || '❓';
}

// ============================================
// BUTTON CUSTOM ID PATTERNS
// ============================================
export const BUTTON_PREFIXES = {
  SUBMIT: 'cfs_submit_',
  APPROVE: 'cfs_approve_',
  REJECT: 'cfs_reject_',
  EDIT_TITLE: 'cfs_edit_title_',
  EDIT_CONTENT: 'cfs_edit_content_',
  DELETE: 'cfs_info_delete_',
  DELETE_CONFIRM: 'cfs_info_delete_confirm_',
  DELETE_CANCEL: 'cfs_info_delete_cancel_',
  COMMENT: 'cfs_comment_anonymous_',
  // Info buttons (from cfsinfo command)
  INFO_APPROVE: 'cfs_info_approve_',
  INFO_REJECT: 'cfs_info_reject_',
  INFO_EDIT_TITLE: 'cfs_info_edit_title_',
  INFO_EDIT_CONTENT: 'cfs_info_edit_content_',
  // List buttons
  LIST_FIRST: 'cfs_list_first_',
  LIST_PREV: 'cfs_list_prev_',
  LIST_NEXT: 'cfs_list_next_',
  LIST_LAST: 'cfs_list_last_',
  FILTER_ALL: 'cfs_filter_all_',
  FILTER_APPROVED: 'cfs_filter_approved_',
  FILTER_PENDING: 'cfs_filter_pending_',
  FILTER_DELETED: 'cfs_filter_deleted_',
};

// ============================================
// MODAL CUSTOM ID PATTERNS
// ============================================
export const MODAL_PREFIXES = {
  SUBMIT_NAMED: 'cfs_modal_named_',
  SUBMIT_ANONYMOUS: 'cfs_modal_anonymous_',
  EDIT_TITLE: 'cfs_edit_title_modal_',
  EDIT_CONTENT: 'cfs_info_edit_content_modal_',
  COMMENT: 'cfs_comment_modal_',
};

// ============================================
// VALIDATION RULES
// ============================================
export const VALIDATION = {
  CONTENT_MAX_LENGTH: 4000,
  TITLE_MAX_LENGTH: 200,
  COMMENT_MAX_LENGTH: 1800,
  ITEMS_PER_PAGE: 10,
  CONTENT_PREVIEW_LENGTH: 100, // For list display
  TITLE_WORD_COUNT: 15, // For Gemini AI title generation
  CONTENT_MIN_LENGTH_FOR_AI: 50, // Minimum length để gọi Gemini API
};

// ============================================
// FILTER OPTIONS
// ============================================
export const FILTERS = {
  ALL: 'all',
  PENDING: 'pending',
  APPROVED: 'approved',
  DELETED: 'deleted',
};

// ============================================
// BUTTON LABELS (Vietnamese)
// ============================================
export const BUTTON_LABELS = {
  SUBMIT_NAMED: '👤 Gửi hiện tên',
  SUBMIT_ANONYMOUS: '🔒 Gửi ẩn danh',
  APPROVE: '✅ Duyệt',
  REJECT: '❌ Không duyệt',
  EDIT_TITLE: '✏️ Sửa tiêu đề',
  EDIT_CONTENT: '📝 Sửa nội dung',
  DELETE: '🗑️ Xóa',
  DELETE_CONFIRM: '✅ Đồng ý',
  DELETE_CANCEL: '❌ Hủy',
  COMMENT_ANONYMOUS: '💬 Bình luận ẩn danh',
  // Navigation
  FIRST: '<<',
  PREV: '<',
  NEXT: '>',
  LAST: '>>',
  // Filters
  FILTER_ALL: '📋 Tất cả',
  FILTER_APPROVED: '✅ Đã duyệt',
  FILTER_PENDING: '⏳ Đang chờ',
  FILTER_DELETED: '🗑️ Đã xóa',
};

