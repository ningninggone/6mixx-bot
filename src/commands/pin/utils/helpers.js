/**
 * Pin Utility Helpers
 * All pure functions, formatting, and utility logic
 */

import { LIMITS } from './constants.js';

/**
 * Validate pin content
 * @param {string} content - Content to validate
 * @returns {{valid: boolean, error?: string}}
 */
export function validatePinContent(content) {
  if (!content || !content.trim()) {
    return { valid: false, error: 'MISSING_CONTENT' };
  }

  if (content.length > LIMITS.MAX_CONTENT_LENGTH) {
    return { valid: false, error: 'CONTENT_TOO_LONG' };
  }

  return { valid: true };
}

/**
 * Format content preview for list display
 * @param {string} content - Full content
 * @returns {string} Truncated content
 */
export function formatContentPreview(content) {
  if (!content) return '';

  const preview = content.slice(0, LIMITS.LIST_PREVIEW_LENGTH);
  return preview.length < content.length ? `${preview}...` : preview;
}

/**
 * Format pin status for display
 * @param {boolean} isActive - Active status
 * @returns {string} Status string
 */
export function formatPinStatus(isActive) {
  return isActive ? 'Đang chạy' : 'Đang dừng';
}

