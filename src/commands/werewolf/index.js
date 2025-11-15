/**
 * Werewolf Feature - Public API
 * Clean exports following SOLID principles
 */

// ============================================
// REPOSITORIES
// ============================================
export { werewolfGameRepository } from './repositories/index.js';

// ============================================
// SERVICES
// ============================================
export {
  werewolfChannelService,
  werewolfGameService,
  werewolfLobbyService,
  werewolfRoleService,
  werewolfNightService,
  werewolfActionService,
  werewolfWolfService,
  werewolfDayService,
  werewolfVoteService
} from './services/index.js';

// ============================================
// HANDLERS
// ============================================
export { werewolfHandler } from './handlers/index.js';

// ============================================
// UTILITIES
// ============================================
export { WEREWOLF_CONFIG } from './utils/config.js';
export { MESSAGES } from './utils/messages.js';
export * from './utils/helpers.js';
