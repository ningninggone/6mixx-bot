/**
 * Ticket System - Public API
 * Clean exports following SOLID principles
 */

// ============================================
// REPOSITORIES
// ============================================
export { ticketRepository, cacheRepository } from './repositories/index.js';

// ============================================
// SERVICES
// ============================================
export { ticketService, validationService } from './services/index.js';

// ============================================
// HANDLERS
// ============================================
export { ticketHandler } from './handlers/index.js';

// ============================================
// UTILITIES
// ============================================
export * from './utils/constants.js';
export { TICKET_MESSAGES } from './utils/messages.js';
export * from './utils/helpers.js';

