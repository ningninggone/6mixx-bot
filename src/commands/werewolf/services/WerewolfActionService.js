import { werewolfGameService } from './index.js';
import { WEREWOLF_CONFIG } from '../utils/config.js';
import { MESSAGES } from '../utils/messages.js';
import { createInfoEmbed } from '../../../utils/createEmbed.js';
import { logger } from '../../../utils/logger.js';

/**
 * WerewolfActionService - Individual night actions (Guard, Seer)
 * Singleton pattern
 *
 * Responsibilities:
 * - Execute guard protection actions
 * - Execute seer checking actions
 * - Handle action results and DMs
 */
class WerewolfActionService {
  /**
   * Execute guard protection action
   * @param {string} gameId - Game ID
   * @param {string} userId - Guard user ID
   * @param {string} targetUserId - Target user ID to protect
   * @param {Client} client - Discord client
   * @returns {Promise<{success: boolean, error?: string}>}
   */
  async executeGuardAction(gameId, userId, targetUserId, client) {
    try {
      // Validate guard
      const gameResult = await werewolfGameService.werewolfGameRepository.findById(gameId);
      if (!gameResult.success) {
        return gameResult;
      }

      const game = gameResult.data;
      const guard = game.players.find(
        p => p.userId === userId && p.role === WEREWOLF_CONFIG.ROLES.GUARD && p.isAlive
      );

      if (!guard) {
        return { success: false, error: 'INVALID_GUARD' };
      }

      // Check if can protect (not the same as last night)
      if (targetUserId === game.currentNightActions.guardLastProtected) {
        return { success: false, error: 'CANNOT_PROTECT_SAME_TARGET' };
      }

      // Update night actions
      const nightActions = {
        ...game.currentNightActions,
        guardProtected: targetUserId,
        guardLastProtected: targetUserId, // ✅ Fix: Update for next night restriction
        guardVoted: true
      };

      const updateResult = await werewolfGameService.updateNightActions(gameId, nightActions);
      if (!updateResult.success) {
        return updateResult;
      }

      // Send confirmation DM to guard
      const targetName =
        game.players.find(p => p.userId === targetUserId)?.displayName || 'Unknown';
      await this.sendGuardResultDM(userId, targetName, client);

      return { success: true };
    } catch (error) {
      logger.error('[WerewolfActionService] Error executing guard action', error, {
        module: 'WerewolfActionService',
        function: 'executeGuardAction',
        gameId,
        userId
      });
      return { success: false, error: 'GUARD_ACTION_FAILED' };
    }
  }

  /**
   * Execute seer checking action
   * @param {string} gameId - Game ID
   * @param {string} userId - Seer user ID
   * @param {string} targetUserId - Target user ID to check
   * @param {Client} client - Discord client
   * @returns {Promise<{success: boolean, error?: string}>}
   */
  async executeSeerAction(gameId, userId, targetUserId, client) {
    try {
      // Validate seer
      const gameResult = await werewolfGameService.werewolfGameRepository.findById(gameId);
      if (!gameResult.success) {
        return gameResult;
      }

      const game = gameResult.data;
      const seer = game.players.find(
        p => p.userId === userId && p.role === WEREWOLF_CONFIG.ROLES.SEER && p.isAlive
      );

      if (!seer) {
        return { success: false, error: 'INVALID_SEER' };
      }

      // Cannot check self
      if (targetUserId === userId) {
        return { success: false, error: 'CANNOT_CHECK_SELF' };
      }

      const target = game.players.find(p => p.userId === targetUserId);
      if (!target || !target.isAlive) {
        return { success: false, error: 'INVALID_TARGET' };
      }

      // Update night actions
      const nightActions = {
        ...game.currentNightActions,
        seerChecked: targetUserId,
        seerVoted: true
      };

      const updateResult = await werewolfGameService.updateNightActions(gameId, nightActions);
      if (!updateResult.success) {
        return updateResult;
      }

      // Determine if target is wolf
      const isWolf = [
        WEREWOLF_CONFIG.ROLES.WEREWOLF,
        WEREWOLF_CONFIG.ROLES.SLEEP_WOLF,
        WEREWOLF_CONFIG.ROLES.CURSE_WOLF
      ].includes(target.role);

      // Send result DM to seer
      await this.sendSeerResultDM(userId, target.displayName, isWolf, target.role, client);

      return { success: true };
    } catch (error) {
      logger.error('[WerewolfActionService] Error executing seer action', error, {
        module: 'WerewolfActionService',
        function: 'executeSeerAction',
        gameId,
        userId
      });
      return { success: false, error: 'SEER_ACTION_FAILED' };
    }
  }

  /**
   * Skip guard action
   * @param {string} gameId - Game ID
   * @param {string} userId - Guard user ID
   * @param {Client} client - Discord client
   * @returns {Promise<{success: boolean, error?: string}>}
   */
  async skipGuardAction(gameId, userId, client) {
    try {
      const gameResult = await werewolfGameService.werewolfGameRepository.findById(gameId);
      if (!gameResult.success) {
        return gameResult;
      }

      const nightActions = {
        ...gameResult.data.currentNightActions,
        guardVoted: true
      };

      const updateResult = await werewolfGameService.updateNightActions(gameId, nightActions);
      if (!updateResult.success) {
        return updateResult;
      }

      // Send skip confirmation DM
      await this.sendGuardSkipDM(userId, client);

      return { success: true };
    } catch (error) {
      logger.error('[WerewolfActionService] Error skipping guard action', error, {
        module: 'WerewolfActionService',
        function: 'skipGuardAction',
        gameId,
        userId
      });
      return { success: false, error: 'GUARD_SKIP_FAILED' };
    }
  }

  /**
   * Skip seer action
   * @param {string} gameId - Game ID
   * @param {string} userId - Seer user ID
   * @param {Client} client - Discord client
   * @returns {Promise<{success: boolean, error?: string}>}
   */
  async skipSeerAction(gameId, userId, client) {
    try {
      const gameResult = await werewolfGameService.werewolfGameRepository.findById(gameId);
      if (!gameResult.success) {
        return gameResult;
      }

      const nightActions = {
        ...gameResult.data.currentNightActions,
        seerVoted: true
      };

      const updateResult = await werewolfGameService.updateNightActions(gameId, nightActions);
      if (!updateResult.success) {
        return updateResult;
      }

      // Send skip confirmation DM
      await this.sendSeerSkipDM(userId, client);

      return { success: true };
    } catch (error) {
      logger.error('[WerewolfActionService] Error skipping seer action', error, {
        module: 'WerewolfActionService',
        function: 'skipSeerAction',
        gameId,
        userId
      });
      return { success: false, error: 'SEER_SKIP_FAILED' };
    }
  }

  /**
   * Send guard action result DM
   * @param {string} userId - Guard user ID
   * @param {string} targetName - Target display name
   * @param {Client} client - Discord client
   * @returns {Promise<void>}
   */
  async sendGuardResultDM(userId, targetName, client) {
    try {
      const user = await client.users.fetch(userId);
      const dmChannel = await user.createDM();

      await dmChannel.send({
        embeds: [
          createInfoEmbed({
            title: MESSAGES.NIGHT_ACTION_HANDLERS.GUARD.RESULT.title,
            description: MESSAGES.NIGHT_ACTION_HANDLERS.GUARD.RESULT.description(targetName)
          })
        ]
      });
    } catch (error) {
      logger.error('[WerewolfActionService] Error sending guard DM', error, {
        module: 'WerewolfActionService',
        function: 'sendGuardResultDM',
        userId
      });
    }
  }

  /**
   * Send guard skip DM
   * @param {string} userId - Guard user ID
   * @param {Client} client - Discord client
   * @returns {Promise<void>}
   */
  async sendGuardSkipDM(userId, client) {
    try {
      const user = await client.users.fetch(userId);
      const dmChannel = await user.createDM();

      await dmChannel.send({
        embeds: [
          createInfoEmbed({
            description: MESSAGES.NIGHT_ACTION_HANDLERS.GUARD.SKIP.description
          })
        ]
      });
    } catch (error) {
      logger.error('[WerewolfActionService] Error sending guard skip DM', error, {
        module: 'WerewolfActionService',
        function: 'sendGuardSkipDM',
        userId
      });
    }
  }

  /**
   * Send seer action result DM
   * @param {string} userId - Seer user ID
   * @param {string} targetName - Target display name
   * @param {boolean} isWolf - Whether target is wolf
   * @param {string} role - Target role
   * @param {Client} client - Discord client
   * @returns {Promise<void>}
   */
  async sendSeerResultDM(userId, targetName, isWolf, role, client) {
    try {
      const user = await client.users.fetch(userId);
      const dmChannel = await user.createDM();

      await dmChannel.send({
        embeds: [
          createInfoEmbed({
            title: MESSAGES.NIGHT_ACTION_HANDLERS.SEER.RESULT.title,
            description: MESSAGES.NIGHT_ACTION_HANDLERS.SEER.RESULT.description(
              targetName,
              isWolf,
              role
            )
          })
        ]
      });
    } catch (error) {
      logger.error('[WerewolfActionService] Error sending seer DM', error, {
        module: 'WerewolfActionService',
        function: 'sendSeerResultDM',
        userId
      });
    }
  }

  /**
   * Send seer skip DM
   * @param {string} userId - Seer user ID
   * @param {Client} client - Discord client
   * @returns {Promise<void>}
   */
  async sendSeerSkipDM(userId, client) {
    try {
      const user = await client.users.fetch(userId);
      const dmChannel = await user.createDM();

      await dmChannel.send({
        embeds: [
          createInfoEmbed({
            description: MESSAGES.NIGHT_ACTION_HANDLERS.SEER.SKIP.description
          })
        ]
      });
    } catch (error) {
      logger.error('[WerewolfActionService] Error sending seer skip DM', error, {
        module: 'WerewolfActionService',
        function: 'sendSeerSkipDM',
        userId
      });
    }
  }

  /**
   * Get available guard targets
   * @param {string} gameId - Game ID
   * @returns {Promise<{success: boolean, data?: Array, error?: string}>}
   */
  async getGuardTargets(gameId) {
    try {
      const gameResult = await werewolfGameService.werewolfGameRepository.findById(gameId);
      if (!gameResult.success) {
        return gameResult;
      }

      const game = gameResult.data;
      const alivePlayers = game.players.filter(p => p.isAlive);
      const lastProtected = game.currentNightActions?.guardLastProtected;

      // Exclude last protected target
      const targets = alivePlayers.filter(p => p.userId !== lastProtected);

      return { success: true, data: targets };
    } catch (error) {
      logger.error('[WerewolfActionService] Error getting guard targets', error, {
        module: 'WerewolfActionService',
        function: 'getGuardTargets',
        gameId
      });
      return { success: false, error: 'TARGETS_FAILED' };
    }
  }

  /**
   * Get available seer targets
   * @param {string} gameId - Game ID
   * @param {string} userId - Seer user ID
   * @returns {Promise<{success: boolean, data?: Array, error?: string}>}
   */
  async getSeerTargets(gameId, userId) {
    try {
      const gameResult = await werewolfGameService.werewolfGameRepository.findById(gameId);
      if (!gameResult.success) {
        return gameResult;
      }

      const game = gameResult.data;
      const alivePlayers = game.players.filter(p => p.isAlive && p.userId !== userId);

      return { success: true, data: alivePlayers };
    } catch (error) {
      logger.error('[WerewolfActionService] Error getting seer targets', error, {
        module: 'WerewolfActionService',
        function: 'getSeerTargets',
        gameId,
        userId
      });
      return { success: false, error: 'TARGETS_FAILED' };
    }
  }
}

export const werewolfActionService = new WerewolfActionService();
