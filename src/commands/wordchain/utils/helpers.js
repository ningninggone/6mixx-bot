/**
 * Wordchain Utility Helpers
 * Word validation, random word generation, and other utilities
 */

import { vietnameseDictionary } from '../../../database/data/vietnamese-dictionary.js';
import { WORDCHAIN_CONFIG } from '../../../config/wordchain.js';

/**
 * Kiểm tra từ có trong từ điển không
 * @param {string} word - Từ cần kiểm tra (format: "từ1 từ2")
 * @param {string[]} [parts] - Pre-split parts (tối ưu nếu đã split trước đó)
 * @returns {boolean}
 */
export function isWordInDictionary(word, parts = null) {
  if (!parts) {
    const normalized = word.toLowerCase().trim();
    parts = normalized.split(' ');
  }

  // Phải có đúng 2 từ
  if (parts.length !== 2) return false;

  const [prefix, suffix] = parts;

  // Kiểm tra prefix có trong dictionary không
  const suffixes = vietnameseDictionary[prefix];
  if (!suffixes) return false;

  // Kiểm tra suffix có trong array không
  // Sử dụng includes() vì mỗi array thường < 50 items, nhanh hơn Set cho array nhỏ
  return suffixes.includes(suffix);
}

/**
 * Lấy từ cuối (làm prefix cho từ tiếp theo)
 * VD: "á hậu" → "hậu"
 * @param {string} word - Từ (format: "từ1 từ2")
 * @param {string[]} [parts] - Pre-split parts (tối ưu)
 * @returns {string} - Prefix cho từ tiếp theo
 */
export function getLastChar(word, parts = null) {
  if (!parts) {
    const normalized = word.toLowerCase().trim();
    parts = normalized.split(' ');
  }

  return parts.length >= 2 ? parts[1] : '';
}

/**
 * Lấy từ đầu (prefix của từ hiện tại)
 * VD: "hậu cung" → "hậu"
 * @param {string} word - Từ (format: "từ1 từ2")
 * @param {string[]} [parts] - Pre-split parts (tối ưu)
 * @returns {string} - Prefix của từ hiện tại
 */
export function getFirstChar(word, parts = null) {
  if (!parts) {
    const normalized = word.toLowerCase().trim();
    parts = normalized.split(' ');
  }

  return parts.length >= 1 ? parts[0] : '';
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

  // Early return: Không có từ nào bắt đầu bằng ký tự này
  if (!suffixes?.length) return false;

  // Tạo Set cho lookup nhanh (nếu usedWords đã là Set thì skip)
  const usedWordsSet = usedWords instanceof Set ? usedWords : new Set(usedWords);

  // Tìm từ chưa dùng (early return khi tìm thấy)
  return suffixes.some(suffix => !usedWordsSet.has(`${normalized} ${suffix}`));
}

/**
 * Lấy từ random từ dictionary
 * Chỉ lấy các từ mà từ thứ 2 có nhiều hơn 1 từ có thể nối tiếp
 * @returns {string} - Từ random (format: "từ1 từ2")
 */
export function getRandomWord() {
  const allKeys = Object.keys(vietnameseDictionary);

  // Lặp cho đến khi tìm được từ hợp lệ
  let attempts = 0;
  const maxAttempts = WORDCHAIN_CONFIG.MAX_RANDOM_WORD_ATTEMPTS;

  while (attempts < maxAttempts) {
    const keyIndex = Math.floor(Math.random() * allKeys.length);
    const firstWord = allKeys[keyIndex];
    const values = vietnameseDictionary[firstWord];

    // Bỏ qua nếu chỉ có 1 từ
    if (values.length <= 1) {
      attempts++;
      continue;
    }

    // Lấy từ thứ 2 random
    const lastWord = values[Math.floor(Math.random() * values.length)];
    const fullWord = `${firstWord} ${lastWord}`;

    // Kiểm tra từ thứ 2 có ít nhất 2 từ có thể nối tiếp không
    const nextWordKey = lastWord;
    const nextWords = vietnameseDictionary[nextWordKey];

    if (nextWords && nextWords.length > 1) {
      return fullWord;
    }

    attempts++;
  }

  // Fallback: nếu không tìm được sau maxAttempts lần thử, lấy bất kỳ
  const fallbackKey = allKeys[Math.floor(Math.random() * allKeys.length)];
  const fallbackValues = vietnameseDictionary[fallbackKey];
  const fallbackWord = fallbackValues[Math.floor(Math.random() * fallbackValues.length)];

  return `${fallbackKey} ${fallbackWord}`;
}
