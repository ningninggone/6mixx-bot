import { greetService } from '../services/index.js';

/**
 * GreetHandler - Handle member join/leave events
 * Singleton pattern
 *
 * This handler processes member join/leave events and sends greetings
 */
class GreetHandler {
  /**
   * Handle member join event
   * @param {Object} member - Discord guild member
   * @returns {Promise<void>}
   */
  async handleMemberJoin(member) {
    try {
      await greetService.sendHelloGreeting(member);
    } catch (error) {
      console.error('[GreetHandler] Error handling member join:', error);
    }
  }

  /**
   * Handle member leave event
   * @param {Object} member - Discord guild member
   * @returns {Promise<void>}
   */
  async handleMemberLeave(member) {
    try {
      await greetService.sendGoodbyeGreeting(member);
    } catch (error) {
      console.error('[GreetHandler] Error handling member leave:', error);
    }
  }
}

export const greetHandler = new GreetHandler();

