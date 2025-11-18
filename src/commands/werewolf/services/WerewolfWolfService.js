import { werewolfGameService, werewolfChannelService } from './index.js';
import { WEREWOLF_CONFIG } from '../utils/config.js';
import { MESSAGES } from '../utils/messages.js';
import { createInfoEmbed } from '../../../utils/createEmbed.js';
import { logger } from '../../../utils/logger.js';

/**
 * WerewolfWolfService - Wolf-related actions (Wolves, Sleep Wolf, Curse Wolf, Witch)
 * Singleton pattern
 *
 * Responsibilities:
 * - Execute wolf voting actions
 * - Execute sleep wolf muting actions
 * - Execute curse wolf cursing actions
 * - Execute witch save/poison actions
 */
class WerewolfWolfService {
  /**
   * Execute wolves voting action
   * @param {string} gameId - Game ID
   * @param {string} userId - Wolf user ID
   * @param {string} targetUserId - Target user ID to vote
   * @returns {Promise<{success: boolean, error?: string}>}
   */
  async executeWolvesVote(gameId, userId, targetUserId, client) {
    try {
      // Validate wolf
      const gameResult = await werewolfGameService.werewolfGameRepository.findById(gameId);
      if (!gameResult.success) {
        return gameResult;
      }

      const game = gameResult.data;
      const wolf = game.players.find(
        p =>
          p.userId === userId &&
          [
            WEREWOLF_CONFIG.ROLES.WEREWOLF,
            WEREWOLF_CONFIG.ROLES.SLEEP_WOLF,
            WEREWOLF_CONFIG.ROLES.CURSE_WOLF
          ].includes(p.role) &&
          p.isAlive
      );

      if (!wolf) {
        return { success: false, error: 'INVALID_WOLF' };
      }

      // Update vote
      const wolvesVotes = new Map(game.currentNightActions.wolvesVotes || []);
      wolvesVotes.set(userId, targetUserId);

      const nightActions = {
        ...game.currentNightActions,
        wolvesVotes: wolvesVotes
      };

      // Check if all wolves have voted
      const aliveWolves = game.players.filter(
        p =>
          [
            WEREWOLF_CONFIG.ROLES.WEREWOLF,
            WEREWOLF_CONFIG.ROLES.SLEEP_WOLF,
            WEREWOLF_CONFIG.ROLES.CURSE_WOLF
          ].includes(p.role) && p.isAlive
      );

      const allVoted = aliveWolves.every(w => wolvesVotes.has(w.userId));

      if (allVoted) {
        // Determine target with most votes
        const voteCounts = {};
        for (const target of wolvesVotes.values()) {
          voteCounts[target] = (voteCounts[target] || 0) + 1;
        }

        let maxVotes = 0;
        let target = null;
        for (const [userId, count] of Object.entries(voteCounts)) {
          if (count > maxVotes) {
            maxVotes = count;
            target = userId;
          }
        }

        nightActions.wolvesTarget = target;
        nightActions.wolvesAllVoted = true;
      }

      const updateResult = await werewolfGameService.updateNightActions(gameId, nightActions);

      if (updateResult.success) {
        // Send realtime update to wolves thread
        await this.sendWolvesVoteUpdate(gameId, userId, targetUserId, client);
      }

      return updateResult;
    } catch (error) {
      logger.error('[WerewolfWolfService] Error executing wolves vote', error, {
        module: 'WerewolfWolfService',
        function: 'executeWolvesVote',
        gameId,
        userId
      });
      return { success: false, error: 'WOLVES_VOTE_FAILED' };
    }
  }

  /**
   * Execute sleep wolf action
   * @param {string} gameId - Game ID
   * @param {string} userId - Sleep wolf user ID
   * @param {string} targetUserId - Target user ID to mute
   * @param {Client} client - Discord client
   * @returns {Promise<{success: boolean, error?: string}>}
   */
  async executeSleepWolfAction(gameId, userId, targetUserId, client) {
    try {
      // Validate sleep wolf
      const gameResult = await werewolfGameService.werewolfGameRepository.findById(gameId);
      if (!gameResult.success) {
        return gameResult;
      }

      const game = gameResult.data;
      const sleepWolf = game.players.find(
        p => p.userId === userId && p.role === WEREWOLF_CONFIG.ROLES.SLEEP_WOLF && p.isAlive
      );

      if (!sleepWolf) {
        return { success: false, error: 'INVALID_SLEEP_WOLF' };
      }

      // Check if can mute (not the same as last night)
      if (targetUserId === game.currentNightActions.sleepWolfLastMuted) {
        return { success: false, error: 'CANNOT_MUTE_SAME_TARGET' };
      }

      const target = game.players.find(p => p.userId === targetUserId && p.isAlive);
      if (!target) {
        return { success: false, error: 'INVALID_TARGET' };
      }

      // Update night actions
      const nightActions = {
        ...game.currentNightActions,
        sleepWolfMuted: targetUserId,
        sleepWolfLastMuted: targetUserId, // ✅ Fix: Update for next night restriction
        sleepWolfVoted: true
      };

      const updateResult = await werewolfGameService.updateNightActions(gameId, nightActions);
      if (!updateResult.success) {
        return updateResult;
      }

      // Send confirmation DM
      const targetName = target.displayName;
      await this.sendSleepWolfResultDM(userId, targetName, client);

      return { success: true };
    } catch (error) {
      logger.error('[WerewolfWolfService] Error executing sleep wolf action', error, {
        module: 'WerewolfWolfService',
        function: 'executeSleepWolfAction',
        gameId,
        userId
      });
      return { success: false, error: 'SLEEP_WOLF_ACTION_FAILED' };
    }
  }

  /**
   * Execute curse wolf action
   * @param {string} gameId - Game ID
   * @param {string} userId - Curse wolf user ID
   * @param {boolean} useCurse - Whether to use curse
   * @param {Client} client - Discord client
   * @returns {Promise<{success: boolean, error?: string}>}
   */
  async executeCurseWolfAction(gameId, userId, useCurse, client) {
    try {
      // Validate curse wolf
      const gameResult = await werewolfGameService.werewolfGameRepository.findById(gameId);
      if (!gameResult.success) {
        return gameResult;
      }

      const game = gameResult.data;
      const curseWolf = game.players.find(
        p => p.userId === userId && p.role === WEREWOLF_CONFIG.ROLES.CURSE_WOLF && p.isAlive
      );

      if (!curseWolf) {
        return { success: false, error: 'INVALID_CURSE_WOLF' };
      }

      // Check if already used curse
      if (game.currentNightActions.curseWolfUsed) {
        return { success: false, error: 'CURSE_ALREADY_USED' };
      }

      const wolvesTarget = game.currentNightActions.wolvesTarget;

      if (useCurse && wolvesTarget) {
        // Apply curse - target won't die but becomes wolf
        const nightActions = {
          ...game.currentNightActions,
          curseWolfTarget: wolvesTarget,
          curseWolfUsed: true,
          curseWolfVoted: true
        };

        const updateResult = await werewolfGameService.updateNightActions(gameId, nightActions);
        if (!updateResult.success) {
          return updateResult;
        }

        // Send confirmation DM
        const targetName =
          game.players.find(p => p.userId === wolvesTarget)?.displayName || 'Unknown';
        await this.sendCurseWolfResultDM(userId, targetName, client);

        return { success: true };
      } else {
        // Skip curse
        const nightActions = {
          ...game.currentNightActions,
          curseWolfVoted: true
        };

        const updateResult = await werewolfGameService.updateNightActions(gameId, nightActions);
        return updateResult;
      }
    } catch (error) {
      logger.error('[WerewolfWolfService] Error executing curse wolf action', error, {
        module: 'WerewolfWolfService',
        function: 'executeCurseWolfAction',
        gameId,
        userId
      });
      return { success: false, error: 'CURSE_WOLF_ACTION_FAILED' };
    }
  }

  /**
   * Execute witch save action
   * @param {string} gameId - Game ID
   * @param {string} userId - Witch user ID
   * @param {boolean} useSave - Whether to use save potion
   * @param {Client} client - Discord client
   * @returns {Promise<{success: boolean, error?: string}>}
   */
  async executeWitchSaveAction(gameId, userId, useSave, client) {
    try {
      // Validate witch
      const gameResult = await werewolfGameService.werewolfGameRepository.findById(gameId);
      if (!gameResult.success) {
        return gameResult;
      }

      const game = gameResult.data;
      const witch = game.players.find(
        p => p.userId === userId && p.role === WEREWOLF_CONFIG.ROLES.WITCH && p.isAlive
      );

      if (!witch) {
        return { success: false, error: 'INVALID_WITCH' };
      }

      // Check if save potion already used
      if (game.witchSaveUsed) {
        return { success: false, error: 'SAVE_POTION_USED' };
      }

      const wolvesTarget = game.currentNightActions.wolvesTarget;

      if (useSave && wolvesTarget) {
        // Check if target is also cursed
        const isCursed = wolvesTarget === game.currentNightActions.curseWolfTarget;

        if (isCursed) {
          // Cannot save cursed target
          return { success: false, error: 'CANNOT_SAVE_CURSED' };
        }

        // Use save potion
        const nightActions = {
          ...game.currentNightActions,
          witchSaveTarget: wolvesTarget,
          witchSaveVoted: true
        };

        const updateResult = await werewolfGameService.updateNightActions(gameId, nightActions);
        if (!updateResult.success) {
          return updateResult;
        }

        // Mark save potion as used
        await werewolfGameService.updatePlayer(gameId, userId, { witchSaveUsed: true });

        // Send confirmation DM
        const targetName =
          game.players.find(p => p.userId === wolvesTarget)?.displayName || 'Unknown';
        await this.sendWitchSaveResultDM(userId, targetName, client);

        return { success: true };
      } else {
        // Skip save
        const nightActions = {
          ...game.currentNightActions,
          witchSaveVoted: true
        };

        const updateResult = await werewolfGameService.updateNightActions(gameId, nightActions);
        return updateResult;
      }
    } catch (error) {
      logger.error('[WerewolfWolfService] Error executing witch save action', error, {
        module: 'WerewolfWolfService',
        function: 'executeWitchSaveAction',
        gameId,
        userId
      });
      return { success: false, error: 'WITCH_SAVE_FAILED' };
    }
  }

  /**
   * Execute witch poison action
   * @param {string} gameId - Game ID
   * @param {string} userId - Witch user ID
   * @param {string|null} targetUserId - Target user ID to poison (null to skip)
   * @param {Client} client - Discord client
   * @returns {Promise<{success: boolean, error?: string}>}
   */
  async executeWitchPoisonAction(gameId, userId, targetUserId, client) {
    try {
      // Validate witch
      const gameResult = await werewolfGameService.werewolfGameRepository.findById(gameId);
      if (!gameResult.success) {
        return gameResult;
      }

      const game = gameResult.data;
      const witch = game.players.find(
        p => p.userId === userId && p.role === WEREWOLF_CONFIG.ROLES.WITCH && p.isAlive
      );

      if (!witch) {
        return { success: false, error: 'INVALID_WITCH' };
      }

      // Check if poison potion already used
      if (game.witchPoisonUsed) {
        return { success: false, error: 'POISON_POTION_USED' };
      }

      if (targetUserId) {
        // Validate target
        const target = game.players.find(p => p.userId === targetUserId && p.isAlive);
        if (!target) {
          return { success: false, error: 'INVALID_TARGET' };
        }

        // Cannot poison self
        if (targetUserId === userId) {
          return { success: false, error: 'CANNOT_POISON_SELF' };
        }

        // Cannot poison target that was saved
        if (targetUserId === game.currentNightActions.witchSaveTarget) {
          return { success: false, error: 'CANNOT_POISON_SAVED' };
        }

        // Use poison potion
        const nightActions = {
          ...game.currentNightActions,
          witchPoisonTarget: targetUserId,
          witchPoisonVoted: true
        };

        const updateResult = await werewolfGameService.updateNightActions(gameId, nightActions);
        if (!updateResult.success) {
          return updateResult;
        }

        // Mark poison potion as used
        await werewolfGameService.updatePlayer(gameId, userId, { witchPoisonUsed: true });

        // Send confirmation DM
        const targetName = target.displayName;
        await this.sendWitchPoisonResultDM(userId, targetName, client);

        return { success: true };
      } else {
        // Skip poison
        const nightActions = {
          ...game.currentNightActions,
          witchPoisonVoted: true
        };

        const updateResult = await werewolfGameService.updateNightActions(gameId, nightActions);
        return updateResult;
      }
    } catch (error) {
      logger.error('[WerewolfWolfService] Error executing witch poison action', error, {
        module: 'WerewolfWolfService',
        function: 'executeWitchPoisonAction',
        gameId,
        userId
      });
      return { success: false, error: 'WITCH_POISON_FAILED' };
    }
  }

  /**
   * Skip sleep wolf action
   * @param {string} gameId - Game ID
   * @param {string} userId - Sleep wolf user ID
   * @param {Client} client - Discord client
   * @returns {Promise<{success: boolean, error?: string}>}
   */
  async skipSleepWolfAction(gameId, userId, client) {
    try {
      const gameResult = await werewolfGameService.werewolfGameRepository.findById(gameId);
      if (!gameResult.success) {
        return gameResult;
      }

      const nightActions = {
        ...gameResult.data.currentNightActions,
        sleepWolfVoted: true
      };

      const updateResult = await werewolfGameService.updateNightActions(gameId, nightActions);
      if (!updateResult.success) {
        return updateResult;
      }

      // Send skip confirmation DM
      await this.sendSleepWolfSkipDM(userId, client);

      return { success: true };
    } catch (error) {
      logger.error('[WerewolfWolfService] Error skipping sleep wolf action', error, {
        module: 'WerewolfWolfService',
        function: 'skipSleepWolfAction',
        gameId,
        userId
      });
      return { success: false, error: 'SLEEP_WOLF_SKIP_FAILED' };
    }
  }

  /**
   * Get available sleep wolf targets
   * @param {string} gameId - Game ID
   * @returns {Promise<{success: boolean, data?: Array, error?: string}>}
   */
  async getSleepWolfTargets(gameId) {
    try {
      const gameResult = await werewolfGameService.werewolfGameRepository.findById(gameId);
      if (!gameResult.success) {
        return gameResult;
      }

      const game = gameResult.data;
      const alivePlayers = game.players.filter(p => p.isAlive);
      const lastMuted = game.currentNightActions?.sleepWolfLastMuted;

      // Exclude last muted target
      const targets = alivePlayers.filter(p => p.userId !== lastMuted);

      return { success: true, data: targets };
    } catch (error) {
      logger.error('[WerewolfWolfService] Error getting sleep wolf targets', error, {
        module: 'WerewolfWolfService',
        function: 'getSleepWolfTargets',
        gameId
      });
      return { success: false, error: 'TARGETS_FAILED' };
    }
  }

  /**
   * Send sleep wolf result DM
   * @param {string} userId - Sleep wolf user ID
   * @param {string} targetName - Target display name
   * @param {Client} client - Discord client
   * @returns {Promise<void>}
   */
  async sendSleepWolfResultDM(userId, targetName, client) {
    try {
      const user = await client.users.fetch(userId);
      const dmChannel = await user.createDM();

      await dmChannel.send({
        embeds: [
          createInfoEmbed({
            title: MESSAGES.NIGHT_ACTION_HANDLERS.SLEEP_WOLF.RESULT.TITLE,
            description: MESSAGES.NIGHT_ACTION_HANDLERS.SLEEP_WOLF.RESULT.DESCRIPTION(targetName)
          })
        ]
      });
    } catch (error) {
      logger.error('[WerewolfWolfService] Error sending sleep wolf DM', error, {
        module: 'WerewolfWolfService',
        function: 'sendSleepWolfResultDM',
        userId
      });
    }
  }

  /**
   * Send sleep wolf skip DM
   * @param {string} userId - Sleep wolf user ID
   * @param {Client} client - Discord client
   * @returns {Promise<void>}
   */
  async sendSleepWolfSkipDM(userId, client) {
    try {
      const user = await client.users.fetch(userId);
      const dmChannel = await user.createDM();

      await dmChannel.send({
        embeds: [
          createInfoEmbed({
            description: MESSAGES.NIGHT_ACTION_HANDLERS.SLEEP_WOLF.SKIP.DESCRIPTION
          })
        ]
      });
    } catch (error) {
      logger.error('[WerewolfWolfService] Error sending sleep wolf skip DM', error, {
        module: 'WerewolfWolfService',
        function: 'sendSleepWolfSkipDM',
        userId
      });
    }
  }

  /**
   * Send curse wolf result DM
   * @param {string} userId - Curse wolf user ID
   * @param {string} targetName - Target display name
   * @param {Client} client - Discord client
   * @returns {Promise<void>}
   */
  async sendCurseWolfResultDM(userId, targetName, client) {
    try {
      const user = await client.users.fetch(userId);
      const dmChannel = await user.createDM();

      await dmChannel.send({
        embeds: [
          createInfoEmbed({
            title: MESSAGES.NIGHT_ACTION_HANDLERS.CURSE_WOLF.RESULT.TITLE,
            description: MESSAGES.NIGHT_ACTION_HANDLERS.CURSE_WOLF.RESULT.DESCRIPTION(targetName)
          })
        ]
      });
    } catch (error) {
      logger.error('[WerewolfWolfService] Error sending curse wolf DM', error, {
        module: 'WerewolfWolfService',
        function: 'sendCurseWolfResultDM',
        userId
      });
    }
  }

  /**
   * Send witch save result DM
   * @param {string} userId - Witch user ID
   * @param {string} targetName - Target display name
   * @param {Client} client - Discord client
   * @returns {Promise<void>}
   */
  async sendWitchSaveResultDM(userId, targetName, client) {
    try {
      const user = await client.users.fetch(userId);
      const dmChannel = await user.createDM();

      await dmChannel.send({
        embeds: [
          createInfoEmbed({
            title: MESSAGES.NIGHT_ACTION_HANDLERS.WITCH.SAVE.TITLE,
            description: MESSAGES.NIGHT_ACTION_HANDLERS.WITCH.SAVE.DESCRIPTION(targetName)
          })
        ]
      });
    } catch (error) {
      logger.error('[WerewolfWolfService] Error sending witch save DM', error, {
        module: 'WerewolfWolfService',
        function: 'sendWitchSaveResultDM',
        userId
      });
    }
  }

  /**
   * Send witch poison result DM
   * @param {string} userId - Witch user ID
   * @param {string} targetName - Target display name
   * @param {Client} client - Discord client
   * @returns {Promise<void>}
   */
  async sendWitchPoisonResultDM(userId, targetName, client) {
    try {
      const user = await client.users.fetch(userId);
      const dmChannel = await user.createDM();

      await dmChannel.send({
        embeds: [
          createInfoEmbed({
            title: MESSAGES.NIGHT_ACTION_HANDLERS.WITCH.POISON.TITLE,
            description: MESSAGES.NIGHT_ACTION_HANDLERS.WITCH.POISON.DESCRIPTION(targetName)
          })
        ]
      });
    } catch (error) {
      logger.error('[WerewolfWolfService] Error sending witch poison DM', error, {
        module: 'WerewolfWolfService',
        function: 'sendWitchPoisonResultDM',
        userId
      });
    }
  }

  /**
   * Send wolves vote update to thread
   * @param {string} gameId - Game ID
   * @param {string} voterId - Voter user ID
   * @param {string} targetId - Target user ID
   * @param {Client} client - Discord client
   * @returns {Promise<void>}
   */
  async sendWolvesVoteUpdate(gameId, voterId, targetId, client) {
    try {
      // Get game data
      const gameResult = await werewolfGameService.werewolfGameRepository.findById(gameId);
      if (!gameResult.success) return;

      const game = gameResult.data;

      // Get wolves thread
      const threadResult = await werewolfChannelService.getWolfDenThread(
        game.guildId,
        gameId,
        client
      );
      if (!threadResult.success) return;

      const thread = threadResult.data;

      // Get display names
      const voter = game.players.find(p => p.userId === voterId);
      const target = game.players.find(p => p.userId === targetId);

      if (!voter || !target) return;

      // Send vote announcement
      await thread.send({
        embeds: [
          createInfoEmbed({
            title: '🐺 Phiếu Vote Mới',
            description: `<@${voterId}> đã chọn cắn **${target.displayName}**`,
            footer: { text: 'Kết quả sẽ được công bố khi tất cả sói đã vote' }
          })
        ]
      });

      // Send current vote counts (exclude voter names for privacy)
      const wolvesVotes = game.currentNightActions.wolvesVotes || new Map();
      const voteCounts = {};

      for (const votedTarget of wolvesVotes.values()) {
        voteCounts[votedTarget] = (voteCounts[votedTarget] || 0) + 1;
      }

      const voteResults = Object.entries(voteCounts)
        .map(([userId, count]) => {
          const player = game.players.find(p => p.userId === userId);
          return `${player?.displayName || 'Unknown'} - ${count} phiếu`;
        })
        .join('\n');

      await thread.send({
        embeds: [
          createInfoEmbed({
            title: '📊 Kết Quả Vote Hiện Tại',
            description: voteResults || 'Chưa có phiếu vote nào',
            color: 0xff6b6b
          })
        ]
      });
    } catch (error) {
      logger.error('[WerewolfWolfService] Error sending wolves vote update', error, {
        module: 'WerewolfWolfService',
        function: 'sendWolvesVoteUpdate',
        gameId,
        voterId
      });
    }
  }
}

export const werewolfWolfService = new WerewolfWolfService();
