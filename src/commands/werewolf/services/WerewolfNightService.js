import {
  werewolfGameService,
  werewolfChannelService,
  werewolfActionService,
  werewolfWolfService
} from './index.js';
import { delay, createPlayerButtons, createButtonRows } from '../utils/helpers.js';
import { WEREWOLF_CONFIG } from '../utils/config.js';
import { MESSAGES } from '../utils/messages.js';
import { createInfoEmbed } from '../../../utils/createEmbed.js';

/**
 * WerewolfNightService - Night phase orchestration
 * Singleton pattern
 *
 * Responsibilities:
 * - Coordinate night phase execution
 * - Manage night action sequences
 * - Handle night announcements
 */
class WerewolfNightService {
  /**
   * Start night phase
   * @param {string} gameId - Game ID
   * @param {Client} client - Discord client
   * @returns {Promise<{success: boolean, error?: string}>}
   */
  async startNightPhase(gameId, client) {
    try {
      // Update game to night status
      const updateResult = await werewolfGameService.updateGameStatus(gameId, 'night');
      if (!updateResult.success) {
        return updateResult;
      }

      // Get discussion channel
      const gameResult = await werewolfGameService.werewolfGameRepository.findById(gameId);
      if (!gameResult.success) {
        return gameResult;
      }

      const channelResult = await werewolfChannelService.getDiscussionChannel(
        gameResult.data.guildId,
        gameResult.data.channelId,
        client
      );
      if (!channelResult.success) {
        return channelResult;
      }

      const discussionChannel = channelResult.data;

      // Send night start announcement
      await discussionChannel.send({
        embeds: [
          createInfoEmbed({
            title: MESSAGES.GAME_LOOP.NIGHT_START.TITLE(gameResult.data.dayNumber),
            description: MESSAGES.GAME_LOOP.NIGHT_START.DESCRIPTION,
            footer: { text: MESSAGES.GAME_LOOP.NIGHT_START.FOOTER }
          })
        ]
      });

      // Reset night actions
      await this.resetNightActions(gameId, gameResult.data);

      // Execute night action sequence
      await this.executeNightActions(gameId, client, discussionChannel);

      return { success: true };
    } catch (error) {
      console.error('[WerewolfNightService] Error starting night phase:', error);
      return { success: false, error: 'NIGHT_START_FAILED' };
    }
  }

  /**
   * Reset night actions for new night
   * @param {string} gameId - Game ID
   * @param {Object} game - Game data
   * @returns {Promise<{success: boolean, error?: string}>}
   */
  async resetNightActions(gameId, game) {
    try {
      const previousGuardProtected = game.currentNightActions?.guardLastProtected || null;
      const previousSleepWolfMuted = game.currentNightActions?.sleepWolfLastMuted || null;

      const nightActions = {
        guardProtected: null,
        guardLastProtected: previousGuardProtected,
        guardVoted: false,
        seerChecked: null,
        seerVoted: false,
        sleepWolfMuted: null,
        sleepWolfLastMuted: previousSleepWolfMuted,
        sleepWolfVoted: false,
        wolvesTarget: null,
        wolvesVotes: new Map(),
        wolvesAllVoted: false,
        curseWolfTarget: null,
        curseWolfUsed: game.currentNightActions?.curseWolfUsed || false,
        curseWolfVoted: false,
        witchSaveTarget: null,
        witchPoisonTarget: null,
        witchSaveVoted: false,
        witchPoisonVoted: false,
        hunterShot: null,
        hunterVoted: false
      };

      const result = await werewolfGameService.updateNightActions(gameId, nightActions);
      return result;
    } catch (error) {
      console.error('[WerewolfNightService] Error resetting night actions:', error);
      return { success: false, error: 'RESET_FAILED' };
    }
  }

  /**
   * Execute night actions in sequence
   * @param {string} gameId - Game ID
   * @param {Client} client - Discord client
   * @param {Channel} discussionChannel - Discussion channel
   * @returns {Promise<{success: boolean, error?: string}>}
   */
  async executeNightActions(gameId, client, discussionChannel) {
    try {
      // Action 1: Guard
      if (await this.hasRole(gameId, WEREWOLF_CONFIG.ROLES.GUARD)) {
        await this.executeGuardAction(gameId, client, discussionChannel);
        await delay(WEREWOLF_CONFIG.TIMING.ACTION_DELAY);
      }

      // Action 2: Seer
      if (await this.hasRole(gameId, WEREWOLF_CONFIG.ROLES.SEER)) {
        await this.executeSeerAction(gameId, client, discussionChannel);
        await delay(WEREWOLF_CONFIG.TIMING.ACTION_DELAY);
      }

      // Action 3: Sleep Wolf
      if (await this.hasRole(gameId, WEREWOLF_CONFIG.ROLES.SLEEP_WOLF)) {
        await this.executeSleepWolfAction(gameId, client, discussionChannel);
        await delay(WEREWOLF_CONFIG.TIMING.ACTION_DELAY);
      }

      // Action 4: Wolves
      await this.executeWolvesAction(gameId, client, discussionChannel);
      await delay(WEREWOLF_CONFIG.TIMING.ACTION_DELAY);

      // Action 5: Curse Wolf
      if (await this.hasRole(gameId, WEREWOLF_CONFIG.ROLES.CURSE_WOLF)) {
        await this.executeCurseWolfAction(gameId, client, discussionChannel);
        await delay(WEREWOLF_CONFIG.TIMING.ACTION_DELAY);
      }

      // Action 6: Witch
      if (await this.hasRole(gameId, WEREWOLF_CONFIG.ROLES.WITCH)) {
        await this.executeWitchAction(gameId, client, discussionChannel);
        await delay(WEREWOLF_CONFIG.TIMING.ACTION_DELAY);
      }

      // Night ends, move to day phase
      await this.endNightPhase(gameId, client);

      return { success: true };
    } catch (error) {
      console.error('[WerewolfNightService] Error executing night actions:', error);
      return { success: false, error: 'EXECUTION_FAILED' };
    }
  }

  /**
   * Check if game has specific role
   * @param {string} gameId - Game ID
   * @param {string} roleId - Role ID
   * @returns {Promise<boolean>}
   */
  async hasRole(gameId, roleId) {
    try {
      const gameResult = await werewolfGameService.werewolfGameRepository.findById(gameId);
      if (!gameResult.success) return false;

      return gameResult.data.players.some(p => p.role === roleId && p.isAlive);
    } catch (error) {
      console.error('[WerewolfNightService] Error checking role:', error);
      return false;
    }
  }

  /**
   * Execute guard action
   * @param {string} gameId - Game ID
   * @param {Client} client - Discord client
   * @param {Channel} discussionChannel - Discussion channel
   * @returns {Promise<void>}
   */
  async executeGuardAction(gameId, client, discussionChannel) {
    try {
      // Send announcement
      await discussionChannel.send({
        embeds: [
          createInfoEmbed({
            description: MESSAGES.GAME_LOOP.GUARD_WAKE.DESCRIPTION
          })
        ]
      });

      // Get guard player
      const gameResult = await werewolfGameService.werewolfGameRepository.findById(gameId);
      if (!gameResult.success) return;

      const guard = gameResult.data.players.find(
        p => p.role === WEREWOLF_CONFIG.ROLES.GUARD && p.isAlive
      );
      if (!guard) return;

      // Get available targets (exclude last protected)
      const targetsResult = await werewolfActionService.getGuardTargets(gameId);
      if (!targetsResult.success) return;

      // Send DM with buttons
      await this.sendGuardActionDM(guard.userId, targetsResult.data, gameId, client);

      // Wait for guard action time
      await delay(WEREWOLF_CONFIG.TIMING.ACTION_DELAY * 5);

      await discussionChannel.send({
        embeds: [
          createInfoEmbed({
            description: MESSAGES.GAME_LOOP.GUARD_ACTION.ACTION_COMPLETE.DESCRIPTION
          })
        ]
      });
    } catch (error) {
      console.error('[WerewolfNightService] Error executing guard action:', error);
    }
  }

  /**
   * Execute seer action
   * @param {string} gameId - Game ID
   * @param {Client} client - Discord client
   * @param {Channel} discussionChannel - Discussion channel
   * @returns {Promise<void>}
   */
  async executeSeerAction(gameId, client, discussionChannel) {
    try {
      // Send announcement
      await discussionChannel.send({
        embeds: [
          createInfoEmbed({
            description: MESSAGES.GAME_LOOP.SEER_WAKE.DESCRIPTION
          })
        ]
      });

      // Get seer player
      const gameResult = await werewolfGameService.werewolfGameRepository.findById(gameId);
      if (!gameResult.success) return;

      const seer = gameResult.data.players.find(p =>
        p.role === WEREWOLF_CONFIG.ROLES.SEER && p.isAlive
      );
      if (!seer) return;

      // Get available targets (exclude self)
      const targetsResult = await werewolfActionService.getSeerTargets(gameId, seer.userId);
      if (!targetsResult.success) return;

      // Send DM with buttons
      await this.sendSeerActionDM(seer.userId, targetsResult.data, gameId, client);

      // Wait for seer action time
      await delay(WEREWOLF_CONFIG.TIMING.ACTION_DELAY * 5);

      await discussionChannel.send({
        embeds: [
          createInfoEmbed({
            description: MESSAGES.GAME_LOOP.SEER_ACTION.ACTION_COMPLETE.DESCRIPTION
          })
        ]
      });
    } catch (error) {
      console.error('[WerewolfNightService] Error executing seer action:', error);
    }
  }

  /**
   * Execute sleep wolf action
   * @param {string} gameId - Game ID
   * @param {Client} client - Discord client
   * @param {Channel} discussionChannel - Discussion channel
   * @returns {Promise<void>}
   */
  async executeSleepWolfAction(gameId, client, discussionChannel) {
    try {
      // Send announcement
      await discussionChannel.send({
        embeds: [
          createInfoEmbed({
            description: MESSAGES.GAME_LOOP.SLEEP_WOLF_WAKE.DESCRIPTION
          })
        ]
      });

      // Get sleep wolf player
      const gameResult = await werewolfGameService.werewolfGameRepository.findById(gameId);
      if (!gameResult.success) return;

      const sleepWolf = gameResult.data.players.find(
        p => p.role === WEREWOLF_CONFIG.ROLES.SLEEP_WOLF && p.isAlive
      );
      if (!sleepWolf) return;

      // Get available targets (exclude last muted)
      const targetsResult = await werewolfWolfService.getSleepWolfTargets(gameId);
      if (!targetsResult.success) return;

      // Send DM with buttons
      await this.sendSleepWolfActionDM(sleepWolf.userId, targetsResult.data, gameId, client);

      // Wait for sleep wolf action time
      await delay(WEREWOLF_CONFIG.TIMING.ACTION_DELAY * 5);

      await discussionChannel.send({
        embeds: [
          createInfoEmbed({
            description: MESSAGES.GAME_LOOP.SLEEP_WOLF_ACTION.ACTION_COMPLETE.DESCRIPTION
          })
        ]
      });
    } catch (error) {
      console.error('[WerewolfNightService] Error executing sleep wolf action:', error);
    }
  }

  /**
   * Execute wolves action
   * @param {string} gameId - Game ID
   * @param {Client} client - Discord client
   * @param {Channel} discussionChannel - Discussion channel
   * @returns {Promise<void>}
   */
  async executeWolvesAction(gameId, client, discussionChannel) {
    await discussionChannel.send({
      embeds: [
        createInfoEmbed({
          description: MESSAGES.GAME_LOOP.WOLVES_WAKE.DESCRIPTION
        })
      ]
    });

    await delay(WEREWOLF_CONFIG.TIMING.ACTION_DELAY * 10);

    await discussionChannel.send({
      embeds: [
        createInfoEmbed({
          description: MESSAGES.GAME_LOOP.WOLVES_ACTION.ACTION_COMPLETE.DESCRIPTION
        })
      ]
    });
  }

  /**
   * Execute curse wolf action
   * @param {string} gameId - Game ID
   * @param {Client} client - Discord client
   * @param {Channel} discussionChannel - Discussion channel
   * @returns {Promise<void>}
   */
  async executeCurseWolfAction(gameId, client, discussionChannel) {
    await discussionChannel.send({
      embeds: [
        createInfoEmbed({
          description: MESSAGES.GAME_LOOP.CURSE_WOLF_WAKE.DESCRIPTION
        })
      ]
    });

    await delay(WEREWOLF_CONFIG.TIMING.ACTION_DELAY * 5);

    await discussionChannel.send({
      embeds: [
        createInfoEmbed({
          description: MESSAGES.GAME_LOOP.CURSE_WOLF_ACTION.ACTION_COMPLETE.DESCRIPTION
        })
      ]
    });
  }

  /**
   * Execute witch action
   * @param {string} gameId - Game ID
   * @param {Client} client - Discord client
   * @param {Channel} discussionChannel - Discussion channel
   * @returns {Promise<void>}
   */
  async executeWitchAction(gameId, client, discussionChannel) {
    await discussionChannel.send({
      embeds: [
        createInfoEmbed({
          description: MESSAGES.GAME_LOOP.WITCH_WAKE.DESCRIPTION
        })
      ]
    });

    await delay(WEREWOLF_CONFIG.TIMING.ACTION_DELAY * 10);

    await discussionChannel.send({
      embeds: [
        createInfoEmbed({
          description: MESSAGES.GAME_LOOP.WITCH_ACTION_COMPLETE.DESCRIPTION
        })
      ]
    });
  }

  /**
   * End night phase and start day
   * @param {string} gameId - Game ID
   * @param {Client} client - Discord client
   * @returns {Promise<{success: boolean, error?: string}>}
   */
  async endNightPhase(gameId, client) {
    try {
      // Import day service when needed
      const { werewolfDayService } = await import('./WerewolfDayService.js');

      // Start day phase
      await werewolfDayService.startDayPhase(gameId, client);

      return { success: true };
    } catch (error) {
      console.error('[WerewolfNightService] Error ending night phase:', error);
      return { success: false, error: 'END_NIGHT_FAILED' };
    }
  }

  /**
   * Send guard action DM with buttons
   * @param {string} userId - Guard user ID
   * @param {Array} targets - Available targets
   * @param {string} gameId - Game ID
   * @param {Client} client - Discord client
   * @returns {Promise<void>}
   */
  async sendGuardActionDM(userId, targets, gameId, client) {
    try {
      const user = await client.users.fetch(userId);
      const dmChannel = await user.createDM();

      // Add "Skip" option
      const skipButton = new (await import('discord.js')).ButtonBuilder()
        .setCustomId(`ww_guard_none_${gameId}`)
        .setLabel('Bỏ Qua')
        .setStyle((await import('discord.js')).ButtonStyle.Secondary);

      const playerButtons = createPlayerButtons(targets, 'ww_guard', gameId);
      const allButtons = [...playerButtons, skipButton];
      const buttonRows = createButtonRows(allButtons);

      await dmChannel.send({
        embeds: [
          createInfoEmbed({
            title: '🛡️ Bảo Vệ - Đêm nay bạn muốn bảo vệ ai?',
            description:
              'Chọn một người chơi để bảo vệ khỏi sói cắn. Bạn không thể bảo vệ cùng một người 2 đêm liên tiếp.'
          })
        ],
        components: buttonRows
      });
    } catch (error) {
      console.error('[WerewolfNightService] Error sending guard action DM:', error);
    }
  }

  /**
   * Send sleep wolf action DM with buttons
   * @param {string} userId - Sleep wolf user ID
   * @param {Array} targets - Available targets
   * @param {string} gameId - Game ID
   * @param {Client} client - Discord client
   * @returns {Promise<void>}
   */
  async sendSleepWolfActionDM(userId, targets, gameId, client) {
    try {
      const user = await client.users.fetch(userId);
      const dmChannel = await user.createDM();

      // Add "Skip" option
      const skipButton = new (await import('discord.js')).ButtonBuilder()
        .setCustomId(`ww_sleepwolf_none_${gameId}`)
        .setLabel('Bỏ Qua')
        .setStyle((await import('discord.js')).ButtonStyle.Secondary);

      const playerButtons = createPlayerButtons(targets, 'ww_sleepwolf', gameId);
      const allButtons = [...playerButtons, skipButton];
      const buttonRows = createButtonRows(allButtons);

      await dmChannel.send({
        embeds: [
          createInfoEmbed({
            title: '😴 Sói Gây Mê - Đêm nay bạn muốn gây mê ai?',
            description:
              'Chọn một người chơi để gây mê (không nói được vào sáng hôm sau). Bạn không thể gây mê cùng một người 2 đêm liên tiếp.'
          })
        ],
        components: buttonRows
      });
    } catch (error) {
      console.error('[WerewolfNightService] Error sending sleep wolf action DM:', error);
    }
  }

  /**
   * Send seer action DM with buttons
   * @param {string} userId - Seer user ID
   * @param {Array} targets - Available targets
   * @param {string} gameId - Game ID
   * @param {Client} client - Discord client
   * @returns {Promise<void>}
   */
  async sendSeerActionDM(userId, targets, gameId, client) {
    try {
      const user = await client.users.fetch(userId);
      const dmChannel = await user.createDM();

      // Add "Skip" option
      const skipButton = new (await import('discord.js')).ButtonBuilder()
        .setCustomId(`ww_seer_none_${gameId}`)
        .setLabel('Bỏ Qua')
        .setStyle((await import('discord.js')).ButtonStyle.Secondary);

      const playerButtons = createPlayerButtons(targets, 'ww_seer', gameId);
      const allButtons = [...playerButtons, skipButton];
      const buttonRows = createButtonRows(allButtons);

      await dmChannel.send({
        embeds: [
          createInfoEmbed({
            title: '🔮 Tiên Tri - Đêm nay bạn muốn soi ai?',
            description: 'Chọn một người chơi để soi (biết họ là dân hay sói). Bạn không thể soi chính mình.'
          })
        ],
        components: buttonRows
      });
    } catch (error) {
      console.error('[WerewolfNightService] Error sending seer action DM:', error);
    }
  }
}

export const werewolfNightService = new WerewolfNightService();
