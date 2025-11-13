/**
 * WordChain Feature - Public API
 *
 * Clean, modular exports following SOLID principles
 * Use these exports instead of importing directly from internal files
 */

// ============================================
// REPOSITORIES (Data Layer)
// ============================================
export { gameRepository, cacheRepository } from './repositories/index.js';

// ============================================
// SERVICES (Business Logic Layer)
// ============================================
export {
  gameService,
  validationService,
  playerService,
  rewardService
} from './services/index.js';

// ============================================
// HANDLERS (Presentation Layer)
// ============================================
export { messageHandler } from './handlers/index.js';

// ============================================
// UTILITIES
// ============================================
export { getRandomWord } from './utils/getRandomWord.js';
export { vietnameseDictionary } from '../../database/data/vietnamese-dictionary.js';
export {
  isWordInDictionary,
  getLastChar,
  getFirstChar,
  hasNextWord
} from './utils/validateWord.js';

// ============================================
// CONSTANTS
// ============================================
export {
  BATCH_DELAY,
  ERROR_MESSAGE_DELETE_DELAY,
  HELP_MESSAGE_DELETE_DELAY,
  MAX_SEARCH_PER_GAME,
  MAX_SEARCH_RESULTS_DISPLAY,
  TOP_PLAYERS_COUNT,
  MAX_RANDOM_WORD_ATTEMPTS,
  VALIDATION_ERRORS,
  GAME_STATES,
  REQUIRED_WORD_COUNT,
  WORD_SUGGESTION_CHANNEL_ID
} from './utils/constants.js';

export { WORDCHAIN_MESSAGES } from './utils/messages.js';

