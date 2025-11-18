/**
 * Baucua Feature - Public API
 * Clean exports following SOLID principles
 */

// ============================================
// REPOSITORIES
// ============================================
export { cacheRepository } from './repositories/index.js';

// ============================================
// SERVICES
// ============================================
export { baucuaService, validationService } from './services/index.js';

// ============================================
// UTILITIES
// ============================================
export * from './utils/constants.js';
export { BAUCUA_MESSAGES } from './utils/messages.js';
export * from './utils/config.js';
