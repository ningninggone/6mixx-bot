/**
 * Ticket System Configuration
 * Validation rules, constants, and config values for ticket system
 */

// ============================================
// TICKET STATUS
// ============================================
export const TICKET_STATUS = {
  OPEN: 'open',
  CLOSED: 'closed'
};

// ============================================
// TICKET TYPE
// ============================================
export const TICKET_TYPE = {
  REPORT: 'report',
  FEEDBACK: 'feedback'
};

// ============================================
// STATUS MAPPING (Vietnamese text)
// ============================================
export const STATUS_TEXT_MAP = {
  [TICKET_STATUS.OPEN]: 'Đang mở',
  [TICKET_STATUS.CLOSED]: 'Đã đóng'
};

/**
 * Get Vietnamese text cho status
 * @param {string} status - Ticket status
 * @returns {string} Vietnamese text
 */
export function getStatusText(status) {
  return STATUS_TEXT_MAP[status] || status;
}

// ============================================
// BUTTON CUSTOM ID PATTERNS
// ============================================
export const BUTTON_PREFIXES = {
  REPORT_SUBMIT: 'ticket_report_submit',
  FEEDBACK_SUBMIT: 'ticket_feedback_submit',
  // List buttons
  LIST_FIRST: 'ticket_list_first_',
  LIST_PREV: 'ticket_list_prev_',
  LIST_NEXT: 'ticket_list_next_',
  LIST_LAST: 'ticket_list_last_',
  FILTER_ALL: 'ticket_filter_all_',
  FILTER_OPEN: 'ticket_filter_open_',
  FILTER_CLOSED: 'ticket_filter_closed_'
};

// ============================================
// VALIDATION RULES
// ============================================
export const VALIDATION = {
  ITEMS_PER_PAGE: 10
};

// ============================================
// FILTER OPTIONS
// ============================================
export const FILTERS = {
  ALL: 'all',
  OPEN: 'open',
  CLOSED: 'closed'
};

// ============================================
// ERROR CODES
// ============================================
export const ERROR_CODES = {
  NOT_FOUND: 'NOT_FOUND',
  NOT_SETUP: 'NOT_SETUP',
  PERMISSION_DENIED: 'PERMISSION_DENIED',
  INVALID_INPUT: 'INVALID_INPUT',
  SYSTEM_ERROR: 'SYSTEM_ERROR',
  ALREADY_CLOSED: 'ALREADY_CLOSED',
  NOT_AUTHORIZED: 'NOT_AUTHORIZED'
};

// ============================================
// ALIASES
// ============================================
export const STATUS = TICKET_STATUS;
export const TYPE = TICKET_TYPE;
export const LIMITS = VALIDATION;

