/**
 * Werewolf Module - Public API
 * Exports all public interfaces for werewolf game feature
 */

// ============================================
// COMMANDS
// ============================================
export { default as wwstart } from './commands/wwstart.js';
export { default as wwcancel } from './commands/wwcancel.js';

// ============================================
// REPOSITORIES
// ============================================
export { gameRepository } from './repositories/GameRepository.js';

// ============================================
// SERVICES
// ============================================
export { validationService } from './services/ValidationService.js';

// ============================================
// HANDLERS (keep existing utils for handlers)
// ============================================
export {
  handleJoinButton,
  handleLeaveButton,
  handleStartButton,
  handleCancelButton
} from './utils/lobbyHandlers.js';

export {
  handleDayVoteButton,
  handleMayorVoteButton,
  handleMayorDecideButton
} from './utils/dayActionHandlers.js';

export {
  handleGuardVoteButton,
  handleSeerVoteButton,
  handleSleepWolfVoteButton,
  handleWolvesVoteButton,
  handleCurseWolfVoteButton,
  handleWitchSaveButton,
  handleWitchPoisonButton,
  handleHunterVoteButton
} from './utils/nightActionHandlers.js';

export { handleRestartButton, handleCleanupButton } from './utils/endGameHandlers.js';

// ============================================
// UTILITIES
// ============================================
export { WEREWOLF_MESSAGES } from './utils/messages.js';
export * from './utils/constants.js';
export * from './utils/helpers.js';

