import { werewolfGameService } from './index.js';
import { calculateDeaths, delay, delayWithSkip } from '../utils/helpers.js';
import { WEREWOLF_CONFIG } from '../utils/config.js';
import { MESSAGES } from '../utils/messages.js';
import { createInfoEmbed } from '../../../utils/createEmbed.js';
import { logger } from '../../../utils/logger.js';

/**
 * WerewolfDayService - Day phase orchestration and voting
 * Singleton pattern
 *
 * Responsibilities:
 * - Start day phase after night
 * - Handle deaths and announcements
 * - Manage discussion phase
 * - Handle voting phase
 * - Mayor election
 */
class WerewolfDayService {
  /**
   * Start day phase
   * @param {string} gameId - Game ID
   * @param {Client} client - Discord client
   * @returns {Promise<{success: boolean, error?: string}>}
   */
  async startDayPhase(gameId, client) {
    try {
      // Update game to day status
      const updateResult = await werewolfGameService.updateGameStatus(gameId, 'day');
      if (!updateResult.success) {
        return updateResult;
      }

      const gameResult = await werewolfGameService.werewolfGameRepository.findById(gameId);
      if (!gameResult.success) {
        return gameResult;
      }

      const game = gameResult.data;

      // Get discussion channel
      const channelResult = await this.getDiscussionChannel(game.guildId, game.channelId, client);
      if (!channelResult.success) {
        return channelResult;
      }

      const discussionChannel = channelResult.data;

      // Unmute discussion channel for day phase
      await this.unmuteDiscussionChannel(gameId, discussionChannel);

      // Calculate and process deaths
      await this.processDeaths(gameId, client, discussionChannel);

      // Check win condition
      const winResult = await werewolfGameService.checkWinCondition(gameId);
      if (winResult.success && winResult.winner) {
        await werewolfGameService.endGame(gameId, winResult.winner);
        return { success: true };
      }

      // Handle mayor election if needed
      await this.handleMayorElection(gameId, client, discussionChannel);

      // Start discussion
      await this.startDiscussion(gameId, discussionChannel);

      // Start voting
      await this.startVoting(gameId, client, discussionChannel);

      return { success: true };
    } catch (error) {
      logger.error('[WerewolfDayService] Error starting day phase', error, {
        module: 'WerewolfDayService',
        function: 'startDayPhase',
        gameId
      });
      return { success: false, error: 'DAY_START_FAILED' };
    }
  }

  /**
   * Process deaths from night actions
   * @param {string} gameId - Game ID
   * @param {Client} client - Discord client
   * @param {Channel} discussionChannel - Discussion channel
   * @returns {Promise<void>}
   */
  async processDeaths(gameId, client, discussionChannel) {
    try {
      const gameResult = await werewolfGameService.werewolfGameRepository.findById(gameId);
      if (!gameResult.success) return;

      const game = gameResult.data;
      const deaths = calculateDeaths(game);

      // Process each death
      for (const userId of deaths) {
        await werewolfGameService.killPlayer(gameId, userId);

        // Mute dead player in discussion channel
        await this.muteDeadPlayerInDiscussion(game.guildId, game.channelId, userId, client);

        // Move to graveyard thread
        await this.moveToGraveyard(game.guildId, game.createdThreads, userId, client);

        // Remove from wolf thread if wolf
        const player = game.players.find(p => p.userId === userId);
        if (player && this.isWolfRole(player.role)) {
          await this.removeFromWolfDen(game.guildId, game.createdThreads, userId, client);
        }
      }

      // Handle muted players
      if (game.currentNightActions.sleepWolfMuted) {
        await werewolfGameService.mutePlayer(gameId, game.currentNightActions.sleepWolfMuted);
        await this.mutePlayerInDiscussion(
          game.guildId,
          game.channelId,
          game.currentNightActions.sleepWolfMuted,
          client
        );
      }

      // Send death announcements
      await this.sendDeathAnnouncements(gameId, deaths, discussionChannel);

      // Handle hunter death
      if (deaths.length > 0) {
        await this.handleHunterDeaths(gameId, deaths, client, discussionChannel);
      }
    } catch (error) {
      logger.error('[WerewolfDayService] Error processing deaths', error, {
        module: 'WerewolfDayService',
        function: 'processDeaths',
        gameId
      });
    }
  }

  /**
   * Send death announcements
   * @param {string} gameId - Game ID
   * @param {Array} deaths - Array of user IDs who died
   * @param {Channel} discussionChannel - Discussion channel
   * @returns {Promise<void>}
   */
  async sendDeathAnnouncements(gameId, deaths, discussionChannel) {
    try {
      if (deaths.length === 0) {
        await discussionChannel.send({
          embeds: [
            createInfoEmbed({
              title: MESSAGES.GAME_LOOP.DAY_START_NO_DEATHS.title,
              description: MESSAGES.GAME_LOOP.DAY_START_NO_DEATHS.description
            })
          ]
        });
      } else {
        const deathList = deaths.map(id => `<@${id}>`).join(', ');
        await discussionChannel.send({
          embeds: [
            createInfoEmbed({
              title: MESSAGES.GAME_LOOP.DAY_START_WITH_DEATHS.title,
              description: MESSAGES.GAME_LOOP.DAY_START_WITH_DEATHS.description(deathList),
              footer: { text: MESSAGES.GAME_LOOP.DAY_START_WITH_DEATHS.FOOTER }
            })
          ]
        });
      }

      // Announce muted player
      const gameResult = await werewolfGameService.werewolfGameRepository.findById(gameId);
      if (gameResult.success && gameResult.data.currentNightActions.sleepWolfMuted) {
        const mutedPlayer = gameResult.data.players.find(
          p => p.userId === gameResult.data.currentNightActions.sleepWolfMuted
        );
        if (mutedPlayer) {
          await discussionChannel.send({
            embeds: [
              createInfoEmbed({
                title: MESSAGES.GAME_LOOP.MUTED_PLAYER_ANNOUNCEMENT.title,
                description: MESSAGES.GAME_LOOP.MUTED_PLAYER_ANNOUNCEMENT.description(
                  `<@${mutedPlayer.userId}>`
                ),
                footer: { text: MESSAGES.GAME_LOOP.MUTED_PLAYER_ANNOUNCEMENT.FOOTER }
              })
            ]
          });
        }
      }
    } catch (error) {
      logger.error('[WerewolfDayService] Error sending death announcements', error, {
        module: 'WerewolfDayService',
        function: 'sendDeathAnnouncements',
        gameId
      });
    }
  }

  /**
   * Handle mayor election if needed
   * @param {string} gameId - Game ID
   * @param {Client} client - Discord client
   * @param {Channel} discussionChannel - Discussion channel
   * @returns {Promise<void>}
   */
  async handleMayorElection(gameId, client, discussionChannel) {
    try {
      const gameResult = await werewolfGameService.werewolfGameRepository.findById(gameId);
      if (!gameResult.success) return;

      const game = gameResult.data;
      const currentMayor = game.players.find(p => p.isMayor && p.isAlive);

      if (!currentMayor) {
        // Start mayor election
        await this.startMayorElection(gameId, discussionChannel);

        // Wait for voting to complete
        await delayWithSkip(
          WEREWOLF_CONFIG.TIMING.ACTION_DELAY * 10, // Placeholder
          async () => {
            const g = await werewolfGameService.werewolfGameRepository.findById(gameId);
            return g?.data?.mayorAllVoted || false;
          }
        );

        // Process mayor election results
        await this.processMayorElection(gameId, discussionChannel);
      }
    } catch (error) {
      logger.error('[WerewolfDayService] Error handling mayor election', error, {
        module: 'WerewolfDayService',
        function: 'handleMayorElection',
        gameId
      });
    }
  }

  /**
   * Start discussion phase
   * @param {string} gameId - Game ID
   * @param {Channel} discussionChannel - Discussion channel
   * @returns {Promise<void>}
   */
  async startDiscussion(gameId, discussionChannel) {
    try {
      const gameResult = await werewolfGameService.werewolfGameRepository.findById(gameId);
      if (!gameResult.success) return;

      const discussionTime = gameResult.data.settings.discussionTime;

      await discussionChannel.send({
        embeds: [
          createInfoEmbed({
            title: MESSAGES.GAME_LOOP.DISCUSSION_START.title,
            description: MESSAGES.GAME_LOOP.DISCUSSION_START.description(discussionTime),
            footer: { text: MESSAGES.GAME_LOOP.DISCUSSION_START.FOOTER }
          })
        ]
      });

      // Wait for discussion warnings
      await delay((discussionTime - WEREWOLF_CONFIG.TIMING.DISCUSSION_WARNING_30S) * 1000);

      await discussionChannel.send({
        embeds: [
          createInfoEmbed({
            description: MESSAGES.GAME_LOOP.DISCUSSION_WARNING_30S.description
          })
        ]
      });

      await delay(WEREWOLF_CONFIG.TIMING.DISCUSSION_WARNING_10S * 1000);

      await discussionChannel.send({
        embeds: [
          createInfoEmbed({
            description: MESSAGES.GAME_LOOP.DISCUSSION_WARNING_10S.description
          })
        ]
      });

      // End discussion
      await discussionChannel.send({
        embeds: [
          createInfoEmbed({
            description: MESSAGES.GAME_LOOP.DISCUSSION_END.description
          })
        ]
      });

      // Mute discussion channel
      await this.muteDiscussionChannel(gameId, discussionChannel);
    } catch (error) {
      logger.error('[WerewolfDayService] Error in discussion phase', error, {
        module: 'WerewolfDayService',
        function: 'startDiscussion',
        gameId
      });
    }
  }

  /**
   * Start voting phase
   * @param {string} gameId - Game ID
   * @param {Client} client - Discord client
   * @param {Channel} discussionChannel - Discussion channel
   * @returns {Promise<void>}
   */
  async startVoting(gameId, client, discussionChannel) {
    try {
      // Import vote service when needed
      const { werewolfVoteService } = await import('./WerewolfVoteService.js');
      await werewolfVoteService.startVoting(gameId, discussionChannel);
    } catch (error) {
      logger.error('[WerewolfDayService] Error starting voting', error, {
        module: 'WerewolfDayService',
        function: 'startVoting',
        gameId
      });
    }
  }

  /**
   * Handle hunter deaths
   * @param {string} gameId - Game ID
   * @param {Array} deaths - Array of user IDs who died
   * @param {Client} client - Discord client
   * @param {Channel} discussionChannel - Discussion channel
   * @returns {Promise<void>}
   */
  async handleHunterDeaths(gameId, deaths, client, discussionChannel) {
    try {
      const gameResult = await werewolfGameService.werewolfGameRepository.findById(gameId);
      if (!gameResult.success) return;

      const hunterDeaths = deaths.filter(userId => {
        const player = gameResult.data.players.find(p => p.userId === userId);
        return player && player.role === WEREWOLF_CONFIG.ROLES.HUNTER;
      });

      for (const hunterId of hunterDeaths) {
        await discussionChannel.send({
          embeds: [
            createInfoEmbed({
              title: MESSAGES.GAME_LOOP.HUNTER_ACTIVATED.title,
              description: MESSAGES.GAME_LOOP.HUNTER_ACTIVATED.description
            })
          ]
        });

        // Import hunter handler when needed
        const { hunterHandler } = await import('../handlers/HunterHandler.js');
        await hunterHandler.handleHunterDeath(hunterId, gameId, client, discussionChannel);
      }
    } catch (error) {
      logger.error('[WerewolfDayService] Error handling hunter deaths', error, {
        module: 'WerewolfDayService',
        function: 'handleHunterDeaths',
        gameId
      });
    }
  }

  /**
   * Start mayor election
   * @param {string} gameId - Game ID
   * @param {Channel} discussionChannel - Discussion channel
   * @returns {Promise<void>}
   */
  async startMayorElection(gameId, discussionChannel) {
    try {
      const gameResult = await werewolfGameService.werewolfGameRepository.findById(gameId);
      if (!gameResult.success) return;

      // Reset mayor votes
      await werewolfGameService.updateMayorVotes(gameId, new Map(), false);

      await discussionChannel.send({
        embeds: [
          createInfoEmbed({
            title: MESSAGES.GAME_LOOP.MAYOR_ELECTION.title,
            description: MESSAGES.GAME_LOOP.MAYOR_ELECTION.description,
            footer: { text: MESSAGES.GAME_LOOP.MAYOR_ELECTION.FOOTER }
          })
        ]
      });

      // Send voting buttons (placeholder - actual implementation in handlers)
    } catch (error) {
      logger.error('[WerewolfDayService] Error starting mayor election', error, {
        module: 'WerewolfDayService',
        function: 'startMayorElection',
        gameId
      });
    }
  }

  /**
   * Process mayor election results
   * @param {string} gameId - Game ID
   * @param {Channel} discussionChannel - Discussion channel
   * @returns {Promise<void>}
   */
  async processMayorElection(gameId, discussionChannel) {
    try {
      const gameResult = await werewolfGameService.werewolfGameRepository.findById(gameId);
      if (!gameResult.success) return;

      const game = gameResult.data;
      const voteCounts = {};

      // Count votes
      for (const [, candidate] of game.mayorVotes.entries()) {
        voteCounts[candidate] = (voteCounts[candidate] || 0) + 1;
      }

      // Find winner
      let maxVotes = 0;
      let mayorId = null;
      for (const [candidateId, count] of Object.entries(voteCounts)) {
        if (count > maxVotes) {
          maxVotes = count;
          mayorId = candidateId;
        }
      }

      if (mayorId) {
        // Update mayor
        await werewolfGameService.updatePlayer(gameId, mayorId, { isMayor: true, voteCount: 2 });

        await discussionChannel.send({
          embeds: [
            createInfoEmbed({
              title: MESSAGES.GAME_LOOP.MAYOR_ELECTED.title,
              description: MESSAGES.GAME_LOOP.MAYOR_ELECTED.description(`<@${mayorId}>`)
            })
          ]
        });
      }
    } catch (error) {
      logger.error('[WerewolfDayService] Error processing mayor election', error, {
        module: 'WerewolfDayService',
        function: 'processMayorElection',
        gameId
      });
    }
  }

  /**
   * Unmute discussion channel for day phase
   * @param {string} gameId - Game ID
   * @param {Channel} discussionChannel - Discussion channel
   * @returns {Promise<void>}
   */
  async unmuteDiscussionChannel(gameId, discussionChannel) {
    try {
      const gameResult = await werewolfGameService.werewolfGameRepository.findById(gameId);
      if (!gameResult.success) return;

      const alivePlayers = gameResult.data.players.filter(p => p.isAlive);

      for (const player of alivePlayers) {
        await discussionChannel.permissionOverwrites
          .edit(player.userId, {
            SendMessages: true
          })
          .catch(() => {});
      }
    } catch (error) {
      logger.error('[WerewolfDayService] Error unmuting discussion channel', error, {
        module: 'WerewolfDayService',
        function: 'unmuteDiscussionChannel',
        gameId
      });
    }
  }

  /**
   * Mute discussion channel during voting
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
      logger.error('[WerewolfDayService] Error muting discussion channel', error, {
        module: 'WerewolfDayService',
        function: 'muteDiscussionChannel',
        gameId
      });
    }
  }

  /**
   * Move player to graveyard
   * @param {string} guildId - Guild ID
   * @param {Object} threads - Thread IDs
   * @param {string} userId - User ID
   * @param {Client} client - Discord client
   * @returns {Promise<void>}
   */
  async moveToGraveyard(guildId, threads, userId, client) {
    try {
      const { werewolfChannelService } = await import('./index.js');
      await werewolfChannelService.addPlayerToThread(
        guildId,
        null,
        userId,
        'graveyardThread',
        client
      );
    } catch (error) {
      logger.error('[WerewolfDayService] Error moving to graveyard', error, {
        module: 'WerewolfDayService',
        function: 'moveToGraveyard',
        userId
      });
    }
  }

  /**
   * Remove player from wolf den
   * @param {string} guildId - Guild ID
   * @param {Object} threads - Thread IDs
   * @param {string} userId - User ID
   * @param {Client} client - Discord client
   * @returns {Promise<void>}
   */
  async removeFromWolfDen(guildId, threads, userId, client) {
    try {
      const { werewolfChannelService } = await import('./index.js');
      await werewolfChannelService.removePlayerFromThread(
        guildId,
        null,
        userId,
        'wolvesThread',
        client
      );
    } catch (error) {
      logger.error('[WerewolfDayService] Error removing from wolf den', error, {
        module: 'WerewolfDayService',
        function: 'removeFromWolfDen',
        userId
      });
    }
  }

  /**
   * Mute dead player in discussion channel
   * @param {string} guildId - Guild ID
   * @param {string} channelId - Discussion channel ID
   * @param {string} userId - User ID
   * @param {Client} client - Discord client
   * @returns {Promise<void>}
   */
  async muteDeadPlayerInDiscussion(guildId, channelId, userId, client) {
    try {
      const { werewolfChannelService } = await import('./index.js');
      await werewolfChannelService.muteDeadPlayerInDiscussion(guildId, channelId, userId, client);
    } catch (error) {
      logger.error('[WerewolfDayService] Error muting dead player in discussion', error, {
        module: 'WerewolfDayService',
        function: 'muteDeadPlayerInDiscussion',
        userId,
        channelId
      });
    }
  }

  /**
   * Mute player in discussion
   * @param {string} guildId - Guild ID
   * @param {string} channelId - Channel ID
   * @param {string} userId - User ID
   * @param {Client} client - Discord client
   * @returns {Promise<void>}
   */
  async mutePlayerInDiscussion(guildId, channelId, userId, client) {
    try {
      const { werewolfChannelService } = await import('./index.js');
      await werewolfChannelService.mutePlayerInDiscussion(guildId, channelId, userId, client);
    } catch (error) {
      logger.error('[WerewolfDayService] Error muting player', error, {
        module: 'WerewolfDayService',
        function: 'mutePlayerInDiscussion',
        userId,
        channelId
      });
    }
  }

  /**
   * Get discussion channel
   * @param {string} guildId - Guild ID
   * @param {string} channelId - Channel ID
   * @param {Client} client - Discord client
   * @returns {Promise<{success: boolean, data?: Channel, error?: string}>}
   */
  async getDiscussionChannel(guildId, channelId, client) {
    try {
      const guild = await client.guilds.fetch(guildId);
      const channel = await guild.channels.fetch(channelId);

      return { success: true, data: channel };
    } catch (error) {
      logger.error('[WerewolfDayService] Error getting discussion channel', error, {
        module: 'WerewolfDayService',
        function: 'getDiscussionChannel',
        channelId
      });
      return { success: false, error: 'CHANNEL_NOT_FOUND' };
    }
  }

  /**
   * Check if role is wolf role
   * @param {string} roleId - Role ID
   * @returns {boolean}
   */
  isWolfRole(roleId) {
    return [
      WEREWOLF_CONFIG.ROLES.WEREWOLF,
      WEREWOLF_CONFIG.ROLES.SLEEP_WOLF,
      WEREWOLF_CONFIG.ROLES.CURSE_WOLF
    ].includes(roleId);
  }
}

export const werewolfDayService = new WerewolfDayService();
