/**
 * Confession Utility Helpers
 * All pure functions, formatting, and utility logic consolidated in one place
 */

import { STATUS, LIMITS } from './constants.js';

// ============================================
// STATUS HELPERS
// ============================================

const STATUS_TEXT_MAP = {
  [STATUS.PENDING]: 'Chờ duyệt',
  [STATUS.APPROVED]: 'Đã duyệt',
  [STATUS.REJECTED]: 'Từ chối',
  [STATUS.DELETED]: 'Đã xóa'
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
// PARSING HELPERS
// ============================================

/**
 * Parse confessionId từ customId
 * @param {string} customId - Button/Modal customId
 * @param {string} prefix - Prefix pattern (e.g., 'cfs_approve_')
 * @returns {number|null} Confession ID hoặc null nếu không parse được
 */
export function parseConfessionId(customId, prefix) {
  if (!customId || !prefix || !customId.startsWith(prefix)) {
    return null;
  }

  const suffix = customId.slice(prefix.length);
  const confessionId = parseInt(suffix.split('_')[0], 10);

  return isNaN(confessionId) ? null : confessionId;
}

/**
 * Parse confessionId từ customId với multiple prefixes support
 * @param {string} customId - Button/Modal customId
 * @param {string[]} prefixes - Array of prefix patterns
 * @returns {number|null} Confession ID hoặc null
 */
export function parseConfessionIdMultiple(customId, prefixes) {
  for (const prefix of prefixes) {
    const id = parseConfessionId(customId, prefix);
    if (id !== null) {
      return id;
    }
  }
  return null;
}

/**
 * Validate và parse page number từ arguments
 * @param {string[]} args - Command arguments
 * @param {number} defaultPage - Default page (default: 1)
 * @returns {number} Page number
 */
export function parsePageNumber(args, defaultPage = 1) {
  if (!args || args.length === 0) {
    return defaultPage;
  }

  const page = parseInt(args[0], 10);
  return isNaN(page) || page < 1 ? defaultPage : page;
}

/**
 * Parse filter từ arguments
 * @param {string[]} args - Command arguments
 * @param {string} defaultFilter - Default filter (default: 'all')
 * @returns {string} Filter string
 */
export function parseFilter(args, defaultFilter = 'all') {
  if (!args || args.length < 2) {
    return defaultFilter;
  }

  const filter = args[1];
  const validFilters = ['all', 'pending', 'approved', 'deleted'];
  return validFilters.includes(filter) ? filter : defaultFilter;
}

// ============================================
// FORMATTING HELPERS
// ============================================

/**
 * Format confession preview text với ellipsis
 * @param {string} content - Confession content
 * @param {number} maxLength - Maximum length
 * @returns {string} Formatted preview text
 */
export function formatConfessionPreview(content, maxLength = LIMITS.CONTENT_PREVIEW_LENGTH) {
  if (!content) return '';

  if (content.length <= maxLength) {
    return content;
  }

  return content.substring(0, maxLength) + '...';
}

/**
 * Format thời gian cho hiển thị
 * @param {Date} date - Date object
 * @returns {string} Formatted date string
 */
export function formatDateTime(date) {
  if (!date) return 'Không xác định';

  const now = new Date();
  const confessionDate = new Date(date);
  const diffTime = now - confessionDate;
  const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

  // Format giờ và phút (12h format)
  const hours24 = confessionDate.getHours();
  const minutes = confessionDate.getMinutes();
  const hours12 = hours24 === 0 ? 12 : hours24 > 12 ? hours24 - 12 : hours24;
  const formattedTime = `${hours12}:${minutes.toString().padStart(2, '0')}`;
  const period = hours24 >= 12 ? 'CH' : 'SA';
  const displayTime = `${formattedTime} ${period}`;

  if (diffDays === 0) {
    return `Hôm nay lúc ${displayTime}`;
  } else if (diffDays === 1) {
    return `Hôm qua lúc ${displayTime}`;
  } else {
    const day = confessionDate.getDate().toString().padStart(2, '0');
    const month = (confessionDate.getMonth() + 1).toString().padStart(2, '0');
    const year = confessionDate.getFullYear();
    return `Ngày ${day}/${month}/${year} lúc ${displayTime}`;
  }
}

/**
 * Tạo field cho confession trong list embed
 * @param {Object} confession - Confession object
 * @returns {Object} Embed field object
 */
export function createConfessionListField(confession) {
  const statusText = getStatusText(confession.status);
  const author = confession.isAnonymous ? 'Ẩn danh' : confession.authorName;
  const preview = formatConfessionPreview(confession.content);
  const createdAt = formatDateTime(confession.createdAt);

  return {
    name: `Confession #${confession.confessionId} - ${statusText}`,
    value: `**Tác giả:** ${author}\n**Thời gian:** ${createdAt}\n**Nội dung:** ${preview}`,
    inline: false
  };
}

// ============================================
// CONTENT SPLITTING
// ============================================

/**
 * Chia confession thành posting và remaining dựa trên paragraph/sentence boundaries
 * @param {string} content - Nội dung confession
 * @param {number} maxLen - Độ dài tối đa cho posting
 * @returns {Object} { posting: string, remaining: string }
 */
export function splitForPosting(content, maxLen = LIMITS.POSTING_MAX_LENGTH) {
  if (!content) return { posting: '', remaining: '' };

  // 1) Paragraph-first: thử chia theo đoạn văn (double newline)
  const paragraphs = content.split(/\n\s*\n/);
  let posting = '';
  for (const p of paragraphs) {
    const candidate = posting ? posting + '\n\n' + p : p;
    if (candidate.length <= maxLen) posting = candidate;
    else break;
  }

  if (!posting) {
    // 2) Sentence fallback: nếu không có paragraph hoặc paragraph quá dài
    const sentences = content.split(/(?<=[.!?])\s+/);
    for (const s of sentences) {
      const candidate = posting ? posting + ' ' + s : s;
      if (candidate.length <= maxLen) posting = candidate;
      else break;
    }

    if (!posting) {
      // 3) Hard-wrap fallback: nếu câu quá dài (edge case)
      posting = content.slice(0, maxLen);
    }
  }

  const remaining = content.slice(posting.length).replace(/^\s+/, '');
  return { posting, remaining };
}

/**
 * Split remaining content into chunks
 * @param {string} content - Content to split
 * @param {number} chunkSize - Max size per chunk
 * @returns {string[]} Array of chunks
 */
export function splitIntoChunks(content, chunkSize = LIMITS.POSTING_MAX_LENGTH) {
  const chunks = [];
  let tempContent = content;

  while (tempContent.length > 0) {
    const chunk = tempContent.slice(0, chunkSize);
    chunks.push(chunk);
    tempContent = tempContent.slice(chunkSize);
  }

  return chunks;
}

// ============================================
// QUERY BUILDERS
// ============================================

/**
 * Build MongoDB query cho confessions với filter
 * @param {string} guildId - Discord guild ID
 * @param {string} filter - Filter type ('all', 'pending', 'approved', 'deleted')
 * @returns {Object} MongoDB query object
 */
export function buildConfessionQuery(guildId, filter) {
  const query = { guildId };

  if (filter && filter !== 'all') {
    query.status = filter;
  }

  return query;
}

// ============================================
// VALIDATION HELPERS
// ============================================

/**
 * Validate confession access và status
 * @param {Object} confession - Confession object
 * @param {string|string[]|null} requiredStatus - Required status (null = any status)
 * @returns {Object} { valid: boolean, error?: string }
 */
export function validateConfessionAccess(confession, requiredStatus = null) {
  if (!confession) {
    return { valid: false, error: 'Confession không tồn tại!' };
  }

  if (requiredStatus) {
    const statuses = Array.isArray(requiredStatus) ? requiredStatus : [requiredStatus];
    if (!statuses.includes(confession.status)) {
      return {
        valid: false,
        error: `Confession này không ở trạng thái phù hợp.`
      };
    }
  }

  return { valid: true };
}

/**
 * Validate input is not empty
 * @param {string} input - Input to validate
 * @returns {boolean}
 */
export function isValidInput(input) {
  return input && input.trim().length > 0;
}

