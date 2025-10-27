import { vietnameseDictionary } from '../../../data/vietnamese-dictionary.js';

/**
 * Kiểm tra từ có trong từ điển không
 * @param {string} word - Từ cần kiểm tra (format: "từ1 từ2")
 * @returns {boolean}
 */
export function isWordInDictionary(word) {
  const normalized = word.toLowerCase().trim();
  const parts = normalized.split(' ');

  // Phải có đúng 2 từ
  if (parts.length !== 2) return false;

  const [prefix, suffix] = parts;

  // Kiểm tra prefix có trong dictionary không
  const suffixes = vietnameseDictionary[prefix];
  if (!suffixes) return false;

  // Kiểm tra suffix có trong array không
  return suffixes.includes(suffix);
}

/**
 * Lấy từ cuối (làm prefix cho từ tiếp theo)
 * VD: "á hậu" → "hậu"
 * @param {string} word - Từ (format: "từ1 từ2")
 * @returns {string} - Prefix cho từ tiếp theo
 */
export function getLastChar(word) {
  const normalized = word.toLowerCase().trim();
  const parts = normalized.split(' ');
  
  if (parts.length >= 2) {
    // Trả về toàn bộ từ thứ 2
    return parts[1];
  }
  
  return '';
}

/**
 * Lấy từ đầu (prefix của từ hiện tại)
 * VD: "hậu cung" → "hậu" 
 * @param {string} word - Từ (format: "từ1 từ2")
 * @returns {string} - Prefix của từ hiện tại
 */
export function getFirstChar(word) {
  const normalized = word.toLowerCase().trim();
  const parts = normalized.split(' ');
  
  if (parts.length >= 1) {
    // Trả về toàn bộ từ đầu
    return parts[0];
  }
  
  return '';
}

/**
 * Kiểm tra còn từ nào có thể nối tiếp không
 * @param {string} lastChar - Ký tự cuối của từ trước
 * @param {string[]} usedWords - Danh sách từ đã dùng
 * @returns {boolean}
 */
export function hasNextWord(lastChar, usedWords) {
  const normalized = lastChar.toLowerCase();
  const suffixes = vietnameseDictionary[normalized];

  // Không có từ nào bắt đầu bằng ký tự này
  if (!suffixes || suffixes.length === 0) return false;

  // Tạo Set cho lookup nhanh hơn
  const usedWordsSet = new Set(usedWords);

  // Kiểm tra xem có từ nào chưa dùng không
  for (const suffix of suffixes) {
    const fullWord = `${normalized} ${suffix}`;
    if (!usedWordsSet.has(fullWord)) {
      return true;
    }
  }

  return false;
}
