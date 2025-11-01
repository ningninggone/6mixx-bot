import { vietnameseDictionary } from '../../../database/data/vietnamese-dictionary.js';
import { WORDCHAIN_CONFIG } from '../../../config/wordchain.js';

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
  const fallbackWord =
    fallbackValues[Math.floor(Math.random() * fallbackValues.length)];

  return `${fallbackKey} ${fallbackWord}`;
}
