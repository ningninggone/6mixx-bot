/**
 * Confession System Constants
 * All magic numbers, limits, and configuration values
 */

// ============================================
// TIMING CONSTANTS
// ============================================
export const TIMING = {
  THREAD_AUTO_ARCHIVE: 4320 // 7 days in minutes
};

// ============================================
// LIMITS & VALIDATION
// ============================================
export const LIMITS = {
  CONTENT_MAX_LENGTH: 3800,
  COMMENT_MAX_LENGTH: 1800,
  ITEMS_PER_PAGE: 10,
  CONTENT_PREVIEW_LENGTH: 100, // For list display
  POSTING_MAX_LENGTH: 1800 // Max length for first post in thread
};

// ============================================
// CONFESSION STATUS
// ============================================
export const STATUS = {
  PENDING: 'pending',
  APPROVED: 'approved',
  REJECTED: 'rejected',
  DELETED: 'deleted'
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
// BUTTON CUSTOM ID PREFIXES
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
// MODAL CUSTOM ID PREFIXES
// ============================================
export const MODAL_PREFIXES = {
  SUBMIT_NAMED: 'cfs_modal_named_',
  SUBMIT_ANONYMOUS: 'cfs_modal_anonymous_',
  COMMENT: 'cfs_comment_modal_'
};

// ============================================
// ERROR CODES
// ============================================
export const ERROR_CODES = {
  // Permission errors
  PERMISSION_DENIED: 'PERMISSION_DENIED',
  NOT_AUTHORIZED: 'NOT_AUTHORIZED',

  // Validation errors
  INVALID_ID: 'INVALID_ID',
  INVALID_CONTENT: 'INVALID_CONTENT',
  INVALID_PAGE: 'INVALID_PAGE',
  INVALID_CHANNEL_TYPE: 'INVALID_CHANNEL_TYPE',
  MISSING_ARGS: 'MISSING_ARGS',

  // Not found errors
  NOT_FOUND: 'NOT_FOUND',
  NOT_FOUND_CHANNEL: 'NOT_FOUND_CHANNEL',
  NOT_FOUND_THREAD: 'NOT_FOUND_THREAD',

  // Config errors
  NOT_SETUP: 'NOT_SETUP',
  INVALID_CONFIG: 'INVALID_CONFIG',
  MISSING_PERMISSIONS: 'MISSING_PERMISSIONS',

  // Operation errors
  OPERATION_FAILED: 'OPERATION_FAILED',
  CANNOT_SUBMIT: 'CANNOT_SUBMIT',
  CANNOT_APPROVE: 'CANNOT_APPROVE',
  CANNOT_REJECT: 'CANNOT_REJECT',
  CANNOT_DELETE: 'CANNOT_DELETE',
  CANNOT_COMMENT: 'CANNOT_COMMENT'
};

