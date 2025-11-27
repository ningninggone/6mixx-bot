/**
 * Coin Feature Public API
 * Exports all public-facing services, repositories, handlers, and utilities
 */

// Export repositories
export {
  userRepository,
  transactionRepository,
  guildRepository,
  cacheRepository
} from './repositories/index.js';

// Export services
export {
  coinService,
  cooldownService
} from '../../feature/coin/core/index.js';
export {
  transactionService,
  leaderboardService,
  validationService,
  shopService
} from './services/index.js';

// Export handlers
export { coinHandler } from './handlers/index.js';

// Export features
export { default as coinTransfer } from '../../feature/coin/transfer/index.js';
export { transferService } from '../../feature/coin/transfer/TransferService.js';
export { transferRepository } from '../../feature/coin/transfer/TransferRepository.js';

// Export utilities
export * as coinHelpers from './utils/helpers.js';
export * as coinConstants from './utils/constants.js';
export * as coinErrors from './utils/errorHandler.js';
export * as coinUI from './utils/uiHelpers.js';
