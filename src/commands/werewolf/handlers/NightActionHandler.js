import { guardHandler } from './GuardHandler.js';
import { seerHandler } from './SeerHandler.js';
import { sleepWolfHandler } from './SleepWolfHandler.js';
import { wolvesHandler } from './WolvesHandler.js';
import { curseWolfHandler } from './CurseWolfHandler.js';

/**
 * NightActionHandler - Route night action interactions to specific handlers
 * Singleton pattern
 *
 * Responsibilities:
 * - Route button interactions to appropriate role handlers
 */
class NightActionHandler {
  /**
   * Handle guard action - Route to GuardHandler
   * @param {ButtonInteraction} interaction - Discord button interaction
   * @returns {Promise<boolean>} True if handled
   */
  async handleGuardAction(interaction) {
    return await guardHandler.handleGuardAction(interaction);
  }

  /**
   * Handle seer action - Route to SeerHandler
   * @param {ButtonInteraction} interaction - Discord button interaction
   * @returns {Promise<boolean>} True if handled
   */
  async handleSeerAction(interaction) {
    return await seerHandler.handleSeerAction(interaction);
  }

  /**
   * Handle sleep wolf action - Route to SleepWolfHandler
   * @param {ButtonInteraction} interaction - Discord button interaction
   * @returns {Promise<boolean>} True if handled
   */
  async handleSleepWolfAction(interaction) {
    return await sleepWolfHandler.handleSleepWolfAction(interaction);
  }

  /**
   * Handle wolves action - Route to WolvesHandler
   * @param {ButtonInteraction} interaction - Discord button interaction
   * @returns {Promise<boolean>} True if handled
   */
  async handleWolvesAction(interaction) {
    return await wolvesHandler.handleWolvesAction(interaction);
  }

  /**
   * Handle curse wolf action - Route to CurseWolfHandler
   * @param {ButtonInteraction} interaction - Discord button interaction
   * @returns {Promise<boolean>} True if handled
   */
  async handleCurseWolfAction(interaction) {
    return await curseWolfHandler.handleCurseWolfAction(interaction);
  }
}

export const nightActionHandler = new NightActionHandler();
