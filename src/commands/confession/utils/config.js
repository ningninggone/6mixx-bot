/**
 * Confession System Configuration
 * Validation rules, constants, and config values for confession system
 */

// ============================================
// CONFESSION STATUS
// ============================================
export const CONFESSION_STATUS = {
  PENDING: 'pending',
  APPROVED: 'approved',
  REJECTED: 'rejected',
  DELETED: 'deleted'
};

// ============================================
// STATUS MAPPING (Vietnamese text)
// ============================================
export const STATUS_TEXT_MAP = {
  [CONFESSION_STATUS.PENDING]: 'Chờ duyệt',
  [CONFESSION_STATUS.APPROVED]: 'Đã duyệt',
  [CONFESSION_STATUS.REJECTED]: 'Từ chối',
  [CONFESSION_STATUS.DELETED]: 'Đã xóa'
};

/**
 * Get Vietnamese text cho status
 * @param {string} status - Confession status
 * @returns {string} Vietnamese text
 */
export function getStatusText(status) {
  return STATUS_TEXT_MAP[status] || status;
}

// ============================================
// BUTTON CUSTOM ID PATTERNS
// ============================================
export const BUTTON_PREFIXES = {
  SUBMIT: 'cfs_submit_',
  APPROVE: 'cfs_approve_',
  REJECT: 'cfs_reject_',
  DELETE: 'cfs_info_delete_',
  DELETE_CONFIRM: 'cfs_info_delete_confirm_',
  DELETE_CANCEL: 'cfs_info_delete_cancel_',
  COMMENT: 'cfs_comment_anonymous_',
  // Info buttons (from cfsinfo command)
  INFO_APPROVE: 'cfs_info_approve_',
  INFO_REJECT: 'cfs_info_reject_',
  // List buttons
  LIST_FIRST: 'cfs_list_first_',
  LIST_PREV: 'cfs_list_prev_',
  LIST_NEXT: 'cfs_list_next_',
  LIST_LAST: 'cfs_list_last_',
  FILTER_ALL: 'cfs_filter_all_',
  FILTER_APPROVED: 'cfs_filter_approved_',
  FILTER_PENDING: 'cfs_filter_pending_',
  FILTER_DELETED: 'cfs_filter_deleted_'
};

// ============================================
// MODAL CUSTOM ID PATTERNS
// ============================================
export const MODAL_PREFIXES = {
  SUBMIT_NAMED: 'cfs_modal_named_',
  SUBMIT_ANONYMOUS: 'cfs_modal_anonymous_',
  COMMENT: 'cfs_comment_modal_'
};

// ============================================
// VALIDATION RULES
// ============================================
export const LIMITS = {
  CONTENT_MAX_LENGTH: 3600,
  COMMENT_MAX_LENGTH: 1800,
  POSTING_MAX_LENGTH: 1800, // Discord message limit
  ITEMS_PER_PAGE: 10,
  CONTENT_PREVIEW_LENGTH: 100 // For list display
};

// ============================================
// FILTER OPTIONS
// ============================================
export const FILTERS = {
  ALL: 'all',
  PENDING: 'pending',
  APPROVED: 'approved',
  DELETED: 'deleted'
};

// ============================================
// ERROR CODES
// ============================================
export const ERROR_CODES = {
  // Database errors
  DATABASE_ERROR: 'DATABASE_ERROR',
  NOT_FOUND: 'NOT_FOUND',
  DUPLICATE: 'DUPLICATE',

  // Validation errors
  INVALID_DATA: 'INVALID_DATA',
  MISSING_DATA: 'MISSING_DATA',

  // Permission errors
  UNAUTHORIZED: 'UNAUTHORIZED',
  FORBIDDEN: 'FORBIDDEN'
};

// ============================================
// ALIASES
// ============================================
export const STATUS = CONFESSION_STATUS;
export const VALIDATION = LIMITS;
