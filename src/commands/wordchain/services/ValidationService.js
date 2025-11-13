import {
  isWordInDictionary,
  getLastChar,
  getFirstChar,
  hasNextWord
} from '../utils/validateWord.js';
import { VALIDATION_ERRORS } from '../utils/constants.js';

/**
 * ValidationService - Business logic cho word validation
 * Singleton pattern
 *
 * Responsibilities:
 * - Validate player turn
 * - Validate word matching rules
 * - Validate word in dictionary
 * - Validate word not already used
 * - Return structured Result objects
 */
class ValidationService {
  /**
   * Validate player turn (không được chơi 2 lần liên tiếp)
   * @param {Object} game - Game object
   * @param {string} userId - User ID
   * @returns {{success: boolean, error?: string}} Result object
   */
  validatePlayerTurn(game, userId) {
    const lastPlayerId = game.lastPlayer?.userId || null;

    if (lastPlayerId && userId === lastPlayerId) {
      return {
        success: false,
        error: VALIDATION_ERRORS.SAME_PLAYER
      };
    }

    return { success: true };
  }

  /**
   * Validate word match (từ đầu phải khớp với từ cuối của từ trước)
   * @param {string} lastWord - Từ trước
   * @param {string} newWord - Từ mới
   * @param {Array<string>} newWordParts - Pre-split parts của từ mới
   * @returns {{success: boolean, error?: string, data?: {lastChar: string, firstChar: string}}} Result object
   */
  validateWordMatch(lastWord, newWord, newWordParts) {
    const lastChar = getLastChar(lastWord);
    const firstChar = getFirstChar(newWord, newWordParts);

    if (firstChar !== lastChar) {
      return {
        success: false,
        error: VALIDATION_ERRORS.WRONG_CHAR,
        data: { lastChar, firstChar }
      };
    }

    return { success: true, data: { lastChar, firstChar } };
  }

  /**
   * Validate word in dictionary
   * @param {string} word - Word to validate
   * @param {Array<string>} wordParts - Pre-split parts
   * @returns {{success: boolean, error?: string}} Result object
   */
  validateInDictionary(word, wordParts) {
    if (!isWordInDictionary(word, wordParts)) {
      return {
        success: false,
        error: VALIDATION_ERRORS.NOT_IN_DICTIONARY
      };
    }

    return { success: true };
  }

  /**
   * Validate word not already used
   * @param {Object} game - Game object
   * @param {string} word - Word to validate
   * @returns {{success: boolean, error?: string}} Result object
   */
  validateNotUsed(game, word) {
    // Use cached Set for O(1) lookup
    if (game.usedWordsSet && game.usedWordsSet.has(word)) {
      return {
        success: false,
        error: VALIDATION_ERRORS.ALREADY_USED
      };
    }

    return { success: true };
  }

  /**
   * Validate all rules (composite validation)
   * Chạy tất cả validations theo thứ tự tối ưu (cheap checks first)
   *
   * @param {Object} game - Game object
   * @param {string} userId - User ID
   * @param {string} word - Word to validate
   * @param {Array<string>} wordParts - Pre-split word parts
   * @returns {{success: boolean, error?: string, data?: Object}} Result object
   */
  validateAll(game, userId, word, wordParts) {
    // Validation 1: Player turn (O(1) - fastest)
    const turnResult = this.validatePlayerTurn(game, userId);
    if (!turnResult.success) {
      return turnResult;
    }

    // Validation 2: Word match (O(1) - fast)
    const matchResult = this.validateWordMatch(game.currentWord, word, wordParts);
    if (!matchResult.success) {
      return matchResult;
    }

    // Validation 3: Word not used (O(1) - fast with cached Set)
    const usedResult = this.validateNotUsed(game, word);
    if (!usedResult.success) {
      return usedResult;
    }

    // Validation 4: Word in dictionary (O(k) - slowest, check last)
    const dictResult = this.validateInDictionary(word, wordParts);
    if (!dictResult.success) {
      return dictResult;
    }

    // All validations passed
    return {
      success: true,
      data: matchResult.data // Include lastChar, firstChar for further use
    };
  }

  /**
   * Check if game is over (không còn từ nào có thể nối)
   * @param {string} lastWord - Last word played
   * @param {Array<string>} lastWordParts - Pre-split parts
   * @param {Set} usedWordsSet - Set of used words
   * @returns {boolean} True if game is over
   */
  isGameOver(lastWord, lastWordParts, usedWordsSet) {
    const nextChar = getLastChar(lastWord, lastWordParts);
    return !hasNextWord(nextChar, usedWordsSet);
  }
}

// Export singleton instance
export const validationService = new ValidationService();
