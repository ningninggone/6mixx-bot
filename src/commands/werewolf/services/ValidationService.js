/**
 * ValidationService - Validation logic for werewolf module
 * Singleton pattern
 */

import { ERROR_CODES, PLAYER_LIMITS, STATUSES } from '../utils/constants.js';

class ValidationService {
  /**
   * Validate game status is waiting (lobby phase)
   * @param {Object} game - Game object
   * @returns {{ success: boolean, error?: string }}
   */
  validateGameInLobby(game) {
    if (!game || game.status !== STATUSES.WAITING) {
      return { success: false, error: ERROR_CODES.INVALID_PHASE };
    }
    return { success: true };
  }

  /**
   * Validate player count for starting game
   * @param {number} count - Player count
   * @returns {{ success: boolean, error?: string, reason?: string }}
   */
  validatePlayerCount(count) {
    if (count < PLAYER_LIMITS.MIN) {
      return { success: false, error: ERROR_CODES.INVALID_INPUT, reason: 'not_enough' };
    }
    if (count > PLAYER_LIMITS.MAX) {
      return { success: false, error: ERROR_CODES.INVALID_INPUT, reason: 'too_many' };
    }
    return { success: true };
  }

  /**
   * Validate user is host
   * @param {string} userId - User ID
   * @param {string} hostId - Host ID
   * @returns {{ success: boolean, error?: string }}
   */
  validateIsHost(userId, hostId) {
    if (userId !== hostId) {
      return { success: false, error: ERROR_CODES.PERMISSION_DENIED };
    }
    return { success: true };
  }

  /**
   * Validate player hasn't already joined
   * @param {Object} game - Game object
   * @param {string} userId - User ID
   * @returns {{ success: boolean, alreadyJoined?: boolean }}
   */
  validatePlayerNotInGame(game, userId) {
    const alreadyJoined = game.players.some(p => p.userId === userId);
    if (alreadyJoined) {
      return { success: false, alreadyJoined: true };
    }
    return { success: true };
  }

  /**
   * Validate player is in game
   * @param {Object} game - Game object
   * @param {string} userId - User ID
   * @returns {{ success: boolean, playerIndex?: number }}
   */
  validatePlayerInGame(game, userId) {
    const playerIndex = game.players.findIndex(p => p.userId === userId);
    if (playerIndex === -1) {
      return { success: false };
    }
    return { success: true, playerIndex };
  }

  /**
   * Validate room is not full
   * @param {Object} game - Game object
   * @returns {{ success: boolean, error?: string }}
   */
  validateRoomNotFull(game) {
    if (game.players.length >= PLAYER_LIMITS.MAX) {
      return { success: false, error: ERROR_CODES.INVALID_INPUT };
    }
    return { success: true };
  }
}

export const validationService = new ValidationService();
