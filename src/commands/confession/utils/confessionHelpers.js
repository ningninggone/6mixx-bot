import { Confession } from '../../../database/models/Confession.js';
import { getStatusText, VALIDATION } from '../../../config/confession.js';

/**
 * Parse confessionId từ customId
 * @param {string} customId - Button/Modal customId
 * @param {string} prefix - Prefix pattern (e.g., 'cfs_approve_', 'cfs_comment_anonymous_')
 * @returns {number|null} Confession ID hoặc null nếu không parse được
 */
export function parseConfessionId(customId, prefix) {
  if (!customId || !prefix || !customId.startsWith(prefix)) {
    return null;
  }

  // Lấy phần sau prefix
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
 * Lấy confession từ DB với optional status filter
 * @param {string} guildId - Discord guild ID
 * @param {number} confessionId - Confession ID
 * @param {string|string[]|null} statusFilter - Status filter (single string, array, hoặc null)
 * @param {boolean} lean - Use .lean() để return plain object
 * @returns {Promise<Object|null>} Confession object hoặc null
 */
export async function getConfessionById(guildId, confessionId, statusFilter = null, lean = false) {
  const query = { guildId, confessionId };

  // Add status filter nếu có
  if (statusFilter) {
    if (Array.isArray(statusFilter)) {
      query.status = { $in: statusFilter };
    } else {
      query.status = statusFilter;
    }
  }

  let confessionQuery = Confession.findOne(query);

  if (lean) {
    confessionQuery = confessionQuery.lean();
  }

  return await confessionQuery;
}

/**
 * Validate confession access và status
 * @param {Object} confession - Confession object
 * @param {Object} user - Discord user object
 * @param {string|string[]|null} requiredStatus - Required status (null = any status)
 * @returns {Object} { valid: boolean, error?: string }
 */
export function validateConfessionAccess(confession, user, requiredStatus = null) {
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
 * Format confession preview text với ellipsis
 * @param {string} content - Confession content
 * @param {number} maxLength - Maximum length (default: VALIDATION.CONTENT_PREVIEW_LENGTH)
 * @returns {string} Formatted preview text
 */
export function formatConfessionPreview(content, maxLength = VALIDATION.CONTENT_PREVIEW_LENGTH) {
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
function formatDateTime(date) {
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
    // Format ngày/tháng/năm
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

/**
 * Validate và parse page number từ arguments hoặc default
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
 * Parse filter từ arguments hoặc default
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

/**
 * Chia confession thành posting và remaining dựa trên paragraph/sentence boundaries
 * Cải tiến: tránh chia ở giữa từ, ưu tiên word boundaries
 * @param {string} content - Nội dung confession
 * @param {number} maxLen - Độ dài tối đa cho posting (default: 1800)
 * @returns {Object} { posting: string, remaining: string }
 */
export function splitForPosting(content, maxLen = 1800) {
  if (!content) return { posting: '', remaining: '' };

  // Helper: Tìm vị trí cắt gần word boundary nhất
  function findWordBoundary(text, maxPos, minPos = maxPos - 200) {
    // Tìm space gần nhất từ maxPos trở về minPos
    for (let i = maxPos; i >= Math.max(minPos, 0); i--) {
      if (text[i] === ' ' || text[i] === '\n') {
        return i;
      }
    }
    // Nếu không tìm thấy space, tìm punctuation
    for (let i = maxPos; i >= Math.max(minPos, 0); i--) {
      if (/[.!?;:,]/.test(text[i])) {
        return i + 1; // Cắt sau punctuation
      }
    }
    // Fallback: cắt tại maxPos nếu không tìm được boundary tốt
    return maxPos;
  }

  // 1) Paragraph-first: thử chia theo đoạn văn (double newline)
  const paragraphs = content.split(/\n\s*\n/);
  let posting = '';
  for (const p of paragraphs) {
    const candidate = posting ? posting + '\n\n' + p : p;
    if (candidate.length <= maxLen) {
      posting = candidate;
    } else {
      // Nếu paragraph này quá dài, thử chia paragraph này
      if (posting) break; // Đã có posting trước đó, dừng lại

      // Chia paragraph dài thành sentences
      const sentences = p.split(/(?<=[.!?])\s+/);
      let paraPosting = '';
      for (const s of sentences) {
        const candidate = paraPosting ? paraPosting + ' ' + s : s;
        if (candidate.length <= maxLen) {
          paraPosting = candidate;
        } else {
          break;
        }
      }

      if (paraPosting) {
        posting = paraPosting;
        break;
      }
    }
  }

  if (!posting) {
    // 2) Sentence fallback: nếu không có paragraph hoặc paragraph quá dài
    const sentences = content.split(/(?<=[.!?])\s+/);
    for (const s of sentences) {
      // Chỉ thêm sentence nếu nó không quá ngắn (tránh fragment)
      if (s.length < 50 && posting) continue;

      const candidate = posting ? posting + ' ' + s : s;
      if (candidate.length <= maxLen) {
        posting = candidate;
      } else {
        break;
      }
    }

    if (!posting) {
      // 3) Word-aware fallback: tìm word boundary gần nhất thay vì hard cut
      const boundaryPos = findWordBoundary(content, maxLen);
      posting = content.slice(0, boundaryPos);
    }
  }

  // Trim và xử lý remaining
  let remaining = content.slice(posting.length).replace(/^\s+/, '');

  // Validation: loại bỏ punctuation ở đầu remaining nếu nó bắt đầu bằng . ! ?
  if (remaining && remaining.length > 0 && /^[.!?]/.test(remaining[0])) {
    remaining = remaining.slice(1).replace(/^\s+/, '');
  }

  // Additional validation: đảm bảo remaining bắt đầu bằng từ hợp lý
  if (remaining && remaining.length > 0) {
    const firstWord = remaining.split(/\s+/)[0];
    // Nếu remaining bắt đầu bằng từ quá ngắn (< 2 ký tự), điều chỉnh posting
    if (firstWord && firstWord.length < 2) {
      // Điều chỉnh: cắt bớt posting để bao gồm thêm context
      const adjustPos = Math.max(
        posting.lastIndexOf('. '),
        posting.lastIndexOf('! '),
        posting.lastIndexOf('? '),
        posting.lastIndexOf('\n')
      );
      if (adjustPos > maxLen * 0.7) {
        // Chỉ điều chỉnh nếu vị trí hợp lý
        posting = posting.slice(0, adjustPos + 1); // +1 để bao gồm punctuation
        remaining = content.slice(posting.length).replace(/^\s+/, '');
      }
    }
  }

  return {
    posting: posting.trim(),
    remaining: remaining.trim()
  };
}

// Re-export status helpers từ constants để dễ dùng
export { getStatusText };
