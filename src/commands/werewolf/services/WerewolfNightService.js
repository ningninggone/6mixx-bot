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
import { logger } from '../../../utils/logger.js';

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
            title: MESSAGES.GAME_LOOP.NIGHT_START.title(gameResult.data.dayNumber),
            description: MESSAGES.GAME_LOOP.NIGHT_START.description,
            footer: { text: MESSAGES.GAME_LOOP.NIGHT_START.FOOTER }
          })
        ]
      });

      // Mute discussion channel during night
      await this.muteDiscussionChannel(gameId, discussionChannel);

      // Reset night actions
      await this.resetNightActions(gameId, gameResult.data);

      // Execute night action sequence
      await this.executeNightActions(gameId, client, discussionChannel);

      return { success: true };
    } catch (error) {
      logger.error('[WerewolfNightService] Error starting night phase', error, {
        module: 'WerewolfNightService',
        function: 'startNightPhase',
        gameId
      });
      return { success: false, error: 'NIGHT_START_FAILED' };
    }
  }

  /**
   * Mute discussion channel during night phase
   * @param {string} gameId - Game ID
   * @param {Channel} discussionChannel - Discussion channel
   * @returns {Promise<void>}
   */
  async muteDiscussionChannel(gameId, discussionChannel) {
    try {
      const gameResult = await werewolfGameService.werewolfGameRepository.findById(gameId);
      if (!gameResult.success) return;

      const alivePlayers = gameResult.data.players.filter(p => p.isAlive);

      for (const player of alivePlayers) {
        await discussionChannel.permissionOverwrites
          .edit(player.userId, {
            SendMessages: false
          })
          .catch(() => {});
      }
    } catch (error) {
      logger.error('[WerewolfNightService] Error muting discussion channel', error, {
        module: 'WerewolfNightService',
        function: 'muteDiscussionChannel',
        gameId
      });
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
      logger.error('[WerewolfNightService] Error resetting night actions', error, {
        module: 'WerewolfNightService',
        function: 'resetNightActions',
        gameId
      });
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
      logger.error('[WerewolfNightService] Error executing night actions', error, {
        module: 'WerewolfNightService',
        function: 'executeNightActions',
        gameId
      });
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
      logger.error('[WerewolfNightService] Error checking role', error, {
        module: 'WerewolfNightService',
        function: 'hasRole',
        gameId,
        roleId
      });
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
            description: MESSAGES.GAME_LOOP.GUARD_WAKE.description
          })
        ]
      });

      // Get guard player
      const gameResult = await werewolfGameService.werewolfGameRepository.findById(gameId);
      if (!gameResult.success) return;

      const guard = gameResult.data.players.find(
        p => p.role === WEREWOLF_CONFIG.ROLES.GUARD && p.isAlive
      );

      // If guard is dead, fake the timing to avoid revealing death
      if (!guard) {
        await delay(WEREWOLF_CONFIG.TIMING.DEAD_ROLE_DELAY);
        await discussionChannel.send({
          embeds: [
            createInfoEmbed({
              description: MESSAGES.GAME_LOOP.GUARD_ACTION.ACTION_COMPLETE.description
            })
          ]
        });
        return;
      }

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
            description: MESSAGES.GAME_LOOP.GUARD_ACTION.ACTION_COMPLETE.description
          })
        ]
      });
    } catch (error) {
      logger.error('[WerewolfNightService] Error executing guard action', error, {
        module: 'WerewolfNightService',
        function: 'executeGuardAction',
        gameId
      });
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
            description: MESSAGES.GAME_LOOP.SEER_WAKE.description
          })
        ]
      });

      // Get seer player
      const gameResult = await werewolfGameService.werewolfGameRepository.findById(gameId);
      if (!gameResult.success) return;

      const seer = gameResult.data.players.find(
        p => p.role === WEREWOLF_CONFIG.ROLES.SEER && p.isAlive
      );

      // If seer is dead, fake the timing to avoid revealing death
      if (!seer) {
        await delay(WEREWOLF_CONFIG.TIMING.DEAD_ROLE_DELAY);
        await discussionChannel.send({
          embeds: [
            createInfoEmbed({
              description: MESSAGES.GAME_LOOP.SEER_ACTION.ACTION_COMPLETE.description
            })
          ]
        });
        return;
      }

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
            description: MESSAGES.GAME_LOOP.SEER_ACTION.ACTION_COMPLETE.description
          })
        ]
      });
    } catch (error) {
      logger.error('[WerewolfNightService] Error executing seer action', error, {
        module: 'WerewolfNightService',
        function: 'executeSeerAction',
        gameId
      });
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
            description: MESSAGES.GAME_LOOP.SLEEP_WOLF_WAKE.description
          })
        ]
      });

      // Get sleep wolf player
      const gameResult = await werewolfGameService.werewolfGameRepository.findById(gameId);
      if (!gameResult.success) return;

      const sleepWolf = gameResult.data.players.find(
        p => p.role === WEREWOLF_CONFIG.ROLES.SLEEP_WOLF && p.isAlive
      );

      // If sleep wolf is dead, fake the timing to avoid revealing death
      if (!sleepWolf) {
        await delay(WEREWOLF_CONFIG.TIMING.DEAD_ROLE_DELAY);
        await discussionChannel.send({
          embeds: [
            createInfoEmbed({
              description: MESSAGES.GAME_LOOP.SLEEP_WOLF_ACTION.ACTION_COMPLETE.description
            })
          ]
        });
        return;
      }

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
            description: MESSAGES.GAME_LOOP.SLEEP_WOLF_ACTION.ACTION_COMPLETE.description
          })
        ]
      });
    } catch (error) {
      logger.error('[WerewolfNightService] Error executing sleep wolf action', error, {
        module: 'WerewolfNightService',
        function: 'executeSleepWolfAction',
        gameId
      });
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
    try {
      // Send announcement
      await discussionChannel.send({
        embeds: [
          createInfoEmbed({
            description: MESSAGES.GAME_LOOP.WOLVES_WAKE.description
          })
        ]
      });

      // Get wolves
      const gameResult = await werewolfGameService.werewolfGameRepository.findById(gameId);
      if (!gameResult.success) return;

      const wolves = gameResult.data.players.filter(
        p =>
          [
            WEREWOLF_CONFIG.ROLES.WEREWOLF,
            WEREWOLF_CONFIG.ROLES.SLEEP_WOLF,
            WEREWOLF_CONFIG.ROLES.CURSE_WOLF
          ].includes(p.role) && p.isAlive
      );

      // If no wolves are alive, fake the timing to avoid revealing death
      if (wolves.length === 0) {
        await delay(WEREWOLF_CONFIG.TIMING.DEAD_ROLE_DELAY);
        await discussionChannel.send({
          embeds: [
            createInfoEmbed({
              description: MESSAGES.GAME_LOOP.WOLVES_ACTION.ACTION_COMPLETE.description
            })
          ]
        });
        return;
      }

      // Get available targets (all alive players)
      const targets = gameResult.data.players.filter(p => p.isAlive);

      // Send DM to each wolf with voting buttons
      for (const wolf of wolves) {
        await this.sendWolvesVotingDM(wolf.userId, targets, gameId, client);
      }

      // Wait for wolves action time
      await delay(WEREWOLF_CONFIG.TIMING.ACTION_DELAY * 10);

      await discussionChannel.send({
        embeds: [
          createInfoEmbed({
            description: MESSAGES.GAME_LOOP.WOLVES_ACTION.ACTION_COMPLETE.description
          })
        ]
      });
    } catch (error) {
      logger.error('[WerewolfNightService] Error executing wolves action', error, {
        module: 'WerewolfNightService',
        function: 'executeWolvesAction',
        gameId
      });
    }
  }

  /**
   * Execute curse wolf action
   * @param {string} gameId - Game ID
   * @param {Client} client - Discord client
   * @param {Channel} discussionChannel - Discussion channel
   * @returns {Promise<void>}
   */
  async executeCurseWolfAction(gameId, client, discussionChannel) {
    try {
      // Send announcement
      await discussionChannel.send({
        embeds: [
          createInfoEmbed({
            description: MESSAGES.GAME_LOOP.CURSE_WOLF_WAKE.description
          })
        ]
      });

      // Get curse wolf
      const gameResult = await werewolfGameService.werewolfGameRepository.findById(gameId);
      if (!gameResult.success) return;

      const curseWolf = gameResult.data.players.find(
        p => p.role === WEREWOLF_CONFIG.ROLES.CURSE_WOLF && p.isAlive
      );
      if (!curseWolf) return;

      // Check if curse already used
      if (gameResult.data.currentNightActions.curseWolfUsed) {
        // Fake: delay như bình thường mà không gửi DM hay tiết lộ gì
        await delay(WEREWOLF_CONFIG.TIMING.ACTION_DELAY * 5);
      } else {
        // Get wolves target
        const wolvesTarget = gameResult.data.currentNightActions.wolvesTarget;
        if (!wolvesTarget) {
          await discussionChannel.send({
            embeds: [
              createInfoEmbed({
                description: '🌙 Đàn sói chưa chọn người cắn, Sói Nguyền không thể hành động!'
              })
            ]
          });
          return;
        }

        // Send DM with curse options
        await this.sendCurseWolfActionDM(
          curseWolf.userId,
          wolvesTarget,
          gameId,
          client,
          gameResult.data
        );

        // Wait for curse wolf action time
        await delay(WEREWOLF_CONFIG.TIMING.ACTION_DELAY * 5);
      }

      await discussionChannel.send({
        embeds: [
          createInfoEmbed({
            description: MESSAGES.GAME_LOOP.CURSE_WOLF_ACTION.ACTION_COMPLETE.description
          })
        ]
      });
    } catch (error) {
      logger.error('[WerewolfNightService] Error executing curse wolf action', error, {
        module: 'WerewolfNightService',
        function: 'executeCurseWolfAction',
        gameId
      });
    }
  }

  /**
   * Execute witch action
   * @param {string} gameId - Game ID
   * @param {Client} client - Discord client
   * @param {Channel} discussionChannel - Discussion channel
   * @returns {Promise<void>}
   */
  async executeWitchAction(gameId, client, discussionChannel) {
    try {
      // Send announcement
      await discussionChannel.send({
        embeds: [
          createInfoEmbed({
            description: MESSAGES.GAME_LOOP.WITCH_WAKE.description
          })
        ]
      });

      // Get witch
      const gameResult = await werewolfGameService.werewolfGameRepository.findById(gameId);
      if (!gameResult.success) return;

      const witch = gameResult.data.players.find(
        p => p.role === WEREWOLF_CONFIG.ROLES.WITCH && p.isAlive
      );

      // If witch is dead, fake the timing to avoid revealing death
      if (!witch) {
        await delay(WEREWOLF_CONFIG.TIMING.DEAD_ROLE_DELAY);
        await discussionChannel.send({
          embeds: [
            createInfoEmbed({
              description: MESSAGES.GAME_LOOP.WITCH_ACTION_COMPLETE.description
            })
          ]
        });
        return;
      }

      // Get available targets for both actions
      const curseTarget = gameResult.data.currentNightActions.curseWolfTarget;
      const poisonTargets = gameResult.data.players.filter(
        p => p.isAlive && p.userId !== witch.userId && p.userId !== curseTarget
      );

      // Get wolves target (for save action)
      const wolvesTarget = gameResult.data.currentNightActions.wolvesTarget;
      const saveTarget = wolvesTarget && wolvesTarget !== curseTarget ? wolvesTarget : null;

      // Send DM with both poison and save options
      await this.sendWitchActionDM(
        witch.userId,
        poisonTargets,
        saveTarget,
        gameId,
        client,
        gameResult.data
      );

      // Wait for witch action time
      await delay(WEREWOLF_CONFIG.TIMING.ACTION_DELAY * 10);

      await discussionChannel.send({
        embeds: [
          createInfoEmbed({
            description: MESSAGES.GAME_LOOP.WITCH_ACTION_COMPLETE.description
          })
        ]
      });
    } catch (error) {
      logger.error('[WerewolfNightService] Error executing witch action', error, {
        module: 'WerewolfNightService',
        function: 'executeWitchAction',
        gameId
      });
    }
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
      logger.error('[WerewolfNightService] Error ending night phase', error, {
        module: 'WerewolfNightService',
        function: 'endNightPhase',
        gameId
      });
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
      logger.error('[WerewolfNightService] Error sending guard action DM', error, {
        module: 'WerewolfNightService',
        function: 'sendGuardActionDM',
        userId,
        gameId
      });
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
      logger.error('[WerewolfNightService] Error sending sleep wolf action DM', error, {
        module: 'WerewolfNightService',
        function: 'sendSleepWolfActionDM',
        userId,
        gameId
      });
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
            description:
              'Chọn một người chơi để soi (biết họ là dân hay sói). Bạn không thể soi chính mình.'
          })
        ],
        components: buttonRows
      });
    } catch (error) {
      logger.error('[WerewolfNightService] Error sending seer action DM', error, {
        module: 'WerewolfNightService',
        function: 'sendSeerActionDM',
        userId,
        gameId
      });
    }
  }

  /**
   * Send wolves voting DM with buttons
   * @param {string} userId - Wolf user ID
   * @param {Array} targets - Available targets
   * @param {string} gameId - Game ID
   * @param {Client} client - Discord client
   * @returns {Promise<void>}
   */
  async sendWolvesVotingDM(userId, targets, gameId, client) {
    try {
      const user = await client.users.fetch(userId);
      const dmChannel = await user.createDM();

      const playerButtons = createPlayerButtons(targets, 'ww_wolves', gameId);
      const buttonRows = createButtonRows(playerButtons);

      await dmChannel.send({
        embeds: [
          createInfoEmbed({
            title: '🐺 Đàn Sói - Chọn người để cắn!',
            description:
              'Bạn và các sói khác sẽ cùng vote chọn một nạn nhân. Người nhận nhiều phiếu nhất sẽ bị cắn.'
          })
        ],
        components: buttonRows
      });
    } catch (error) {
      logger.error('[WerewolfNightService] Error sending wolves voting DM', error, {
        module: 'WerewolfNightService',
        function: 'sendWolvesVotingDM',
        userId,
        gameId
      });
    }
  }

  /**
   * Send curse wolf action DM with buttons
   * @param {string} userId - Curse wolf user ID
   * @param {string} wolvesTarget - Target selected by wolves
   * @param {string} gameId - Game ID
   * @param {Client} client - Discord client
   * @param {Object} game - Game data
   * @returns {Promise<void>}
   */
  async sendCurseWolfActionDM(userId, wolvesTarget, gameId, client, game) {
    try {
      const user = await client.users.fetch(userId);
      const dmChannel = await user.createDM();

      const target = game.players.find(p => p.userId === wolvesTarget);
      const targetName = target?.displayName || 'Unknown';

      const yesButton = new (await import('discord.js')).ButtonBuilder()
        .setCustomId(`ww_cursewolf_yes_${gameId}`)
        .setLabel('🌙 Dùng Nguyền')
        .setStyle((await import('discord.js')).ButtonStyle.Danger);

      const noButton = new (await import('discord.js')).ButtonBuilder()
        .setCustomId(`ww_cursewolf_no_${gameId}`)
        .setLabel('❌ Không Dùng')
        .setStyle((await import('discord.js')).ButtonStyle.Secondary);

      await dmChannel.send({
        embeds: [
          createInfoEmbed({
            title: '🌙 Sói Nguyền - Quyết định nguyền!',
            description: `Đàn sói đã chọn cắn **${targetName}**. Bạn có muốn nguyền người này thành sói không?\n\n⚠️ **Lưu ý:** Bạn chỉ có thể dùng nguyền 1 lần trong toàn bộ ván chơi!`
          })
        ],
        components: [
          new (await import('discord.js')).ActionRowBuilder().addComponents(yesButton, noButton)
        ]
      });
    } catch (error) {
      logger.error('[WerewolfNightService] Error sending curse wolf action DM', error, {
        module: 'WerewolfNightService',
        function: 'sendCurseWolfActionDM',
        userId,
        gameId
      });
    }
  }

  /**
   * Send witch action DM with poison and save options
   * @param {string} userId - Witch user ID
   * @param {Array} poisonTargets - Available targets for poison
   * @param {string|null} saveTarget - Target for save action
   * @param {string} gameId - Game ID
   * @param {Client} client - Discord client
   * @param {Object} game - Game data
   * @returns {Promise<void>}
   */
  async sendWitchActionDM(userId, poisonTargets, saveTarget, gameId, client, game) {
    try {
      const user = await client.users.fetch(userId);
      const dmChannel = await user.createDM();

      const components = [];
      let description = '';

      // Poison section
      if (!game.witchPoisonUsed && poisonTargets.length > 0) {
        description += '**☠️ Bình Độc (chưa dùng):**\nChọn người để đầu độc (chỉ dùng 1 lần)\n\n';

        const poisonButtons = createPlayerButtons(poisonTargets, 'ww_witch_poison', gameId);
        const skipPoisonButton = new (await import('discord.js')).ButtonBuilder()
          .setCustomId(`ww_witch_poison_none_${gameId}`)
          .setLabel('⏭️ Bỏ qua')
          .setStyle((await import('discord.js')).ButtonStyle.Secondary);

        const allPoisonButtons = [...poisonButtons, skipPoisonButton];
        const poisonRows = createButtonRows(allPoisonButtons);
        components.push(...poisonRows);
      } else if (game.witchPoisonUsed) {
        description += '**☠️ Bình Độc: Đã dùng hết**\n\n';
      }

      // Save section
      if (!game.witchSaveUsed && saveTarget) {
        const target = game.players.find(p => p.userId === saveTarget);
        const targetName = target?.displayName || 'Unknown';

        description += `**💖 Bình Cứu (chưa dùng):**\nĐàn sói chọn: **${targetName}**\nBạn có muốn cứu người này không?\n`;

        const saveButton = new (await import('discord.js')).ButtonBuilder()
          .setCustomId(`ww_witch_save_${gameId}_${saveTarget}`)
          .setLabel('💖 Cứu người')
          .setStyle((await import('discord.js')).ButtonStyle.Success);

        const noSaveButton = new (await import('discord.js')).ButtonBuilder()
          .setCustomId(`ww_witch_save_none_${gameId}`)
          .setLabel('❌ Không cứu')
          .setStyle((await import('discord.js')).ButtonStyle.Secondary);

        const skipSaveButton = new (await import('discord.js')).ButtonBuilder()
          .setCustomId(`ww_witch_save_skip_${gameId}`)
          .setLabel('⏭️ Bỏ qua')
          .setStyle((await import('discord.js')).ButtonStyle.Secondary);

        components.push(
          new (await import('discord.js')).ActionRowBuilder().addComponents(
            saveButton,
            noSaveButton,
            skipSaveButton
          )
        );
      } else if (game.witchSaveUsed) {
        description += '**💖 Bình Cứu: Đã dùng hết**\n';
      } else {
        description += '**💖 Bình Cứu: Không có ai để cứu**\n';
      }

      await dmChannel.send({
        embeds: [
          createInfoEmbed({
            title: '🧙 Phù Thủy - Sử dụng phép thuật!',
            description: description
          })
        ],
        components: components
      });
    } catch (error) {
      logger.error('[WerewolfNightService] Error sending witch action DM', error, {
        module: 'WerewolfNightService',
        function: 'sendWitchActionDM',
        userId,
        gameId
      });
    }
  }
}

export const werewolfNightService = new WerewolfNightService();
