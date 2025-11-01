/**
 * Lấy preview 15 từ đầu từ content
 * @param {string} content - Nội dung confession
 * @param {number} wordCount - Số từ muốn lấy (mặc định 15)
 * @returns {string} Preview text
 */
export function getContentPreview(content, wordCount = 12) {
  if (!content) return '';

  // Split content thành các từ
  const words = content.trim().split(/\s+/);

  // Lấy 15 từ đầu
  const preview = words.slice(0, wordCount).join(' ');

  // Nếu content dài hơn 15 từ, thêm "..."
  if (words.length > wordCount) {
    return `${preview}...`;
  }

  return preview;
}
