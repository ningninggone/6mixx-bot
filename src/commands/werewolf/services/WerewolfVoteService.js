import { werewolfGameService } from './index.js';
import { delayWithSkip } from '../utils/helpers.js';
import { WEREWOLF_CONFIG } from '../utils/config.js';
import { MESSAGES } from '../utils/messages.js';
import { createWarningEmbed, createInfoEmbed } from '../../../utils/createEmbed.js';
import { logger } from '../../../utils/logger.js';

/**
 * WerewolfVoteService - Voting logic and tie handling
 * Singleton pattern
 *
 * Responsibilities:
 * - Handle day voting for execution
 * - Process voting results
 * - Handle tie votes with mayor decision
 * - Hunter shooting actions
 */
class WerewolfVoteService {
  /**
   * Start voting phase
   * @param {string} gameId - Game ID
   * @param {Channel} discussionChannel - Discussion channel
   * @returns {Promise<{success: boolean, error?: string}>}
   */
  async startVoting(gameId, discussionChannel) {
    try {
      const gameResult = await werewolfGameService.werewolfGameRepository.findById(gameId);
      if (!gameResult.success) {
        return gameResult;
      }

      const game = gameResult.data;

      // Reset day votes
      await werewolfGameService.updateDayVotes(gameId, new Map(), false);

      await discussionChannel.send({
        embeds: [
          createWarningEmbed({
            title: MESSAGES.GAME_LOOP.VOTING_START.title,
            description: MESSAGES.GAME_LOOP.VOTING_START.description(game.settings.votingTime),
            footer: { text: MESSAGES.GAME_LOOP.VOTING_START.FOOTER }
          })
        ]
      });

      // Wait for voting to complete or timeout
      await delayWithSkip(
        game.settings.votingTime * 1000,
        async () => {
          const g = await werewolfGameService.werewolfGameRepository.findById(gameId);
          return g?.data?.dayAllVoted || false;
        },
        discussionChannel
      );

      // Process voting results
      await this.processVotingResults(gameId, discussionChannel);

      return { success: true };
    } catch (error) {
      logger.error('[WerewolfVoteService] Error starting voting', error, {
        module: 'WerewolfVoteService',
        function: 'startVoting',
        gameId
      });
      return { success: false, error: 'VOTING_START_FAILED' };
    }
  }

  /**
   * Handle day vote
   * @param {string} gameId - Game ID
   * @param {string} voterId - Voter user ID
   * @param {string|null} targetId - Target user ID (null for skip)
   * @returns {Promise<{success: boolean, error?: string}>}
   */
  async handleDayVote(gameId, voterId, targetId) {
    try {
      // Validate voter
      const gameResult = await werewolfGameService.werewolfGameRepository.findById(gameId);
      if (!gameResult.success) {
        return gameResult;
      }

      const game = gameResult.data;
      const voter = game.players.find(p => p.userId === voterId && p.isAlive);

      if (!voter) {
        return { success: false, error: 'INVALID_VOTER' };
      }

      // Update vote
      const dayVotes = new Map(game.currentDayVotes || []);
      dayVotes.set(voterId, targetId || 'skip');

      // Check if all players have voted
      const alivePlayers = game.players.filter(p => p.isAlive);
      const allVoted = alivePlayers.every(p => dayVotes.has(p.userId));

      const updateResult = await werewolfGameService.updateDayVotes(gameId, dayVotes, allVoted);
      return updateResult;
    } catch (error) {
      logger.error('[WerewolfVoteService] Error handling day vote', error, {
        module: 'WerewolfVoteService',
        function: 'handleDayVote',
        gameId,
        voterId
      });
      return { success: false, error: 'VOTE_FAILED' };
    }
  }

  /**
   * Process voting results
   * @param {string} gameId - Game ID
   * @param {Channel} discussionChannel - Discussion channel
   * @returns {Promise<void>}
   */
  async processVotingResults(gameId, discussionChannel) {
    try {
      const gameResult = await werewolfGameService.werewolfGameRepository.findById(gameId);
      if (!gameResult.success) return;

      const game = gameResult.data;
      const voteCounts = {};

      // Count votes (considering vote weights)
      for (const [voterId, targetId] of game.currentDayVotes.entries()) {
        if (targetId === 'skip') continue;

        const voter = game.players.find(p => p.userId === voterId);
        const voteWeight = voter?.voteCount || 1;

        voteCounts[targetId] = (voteCounts[targetId] || 0) + voteWeight;
      }

      // Find candidate(s) with most votes
      let maxVotes = 0;
      const candidates = [];

      for (const [targetId, count] of Object.entries(voteCounts)) {
        if (count > maxVotes) {
          maxVotes = count;
          candidates.length = 0;
          candidates.push(targetId);
        } else if (count === maxVotes && count > 0) {
          candidates.push(targetId);
        }
      }

      if (candidates.length === 0) {
        // No votes
        await this.handleNoVotes(gameId, discussionChannel);
      } else if (candidates.length === 1) {
        // Clear winner
        await this.executeHanging(gameId, candidates[0], discussionChannel);
      } else {
        // Tie vote
        await this.handleTieVote(gameId, candidates, discussionChannel);
      }
    } catch (error) {
      logger.error('[WerewolfVoteService] Error processing voting results', error, {
        module: 'WerewolfVoteService',
        function: 'processVotingResults',
        gameId
      });
    }
  }

  /**
   * Handle no votes cast
   * @param {string} gameId - Game ID
   * @param {Channel} discussionChannel - Discussion channel
   * @returns {Promise<void>}
   */
  async handleNoVotes(gameId, discussionChannel) {
    try {
      await discussionChannel.send({
        embeds: [
          createInfoEmbed({
            title: MESSAGES.GAME_LOOP.VOTING_NO_RESULT.title,
            description: MESSAGES.GAME_LOOP.VOTING_NO_RESULT.description
          })
        ]
      });

      // Move to next night
      await this.advanceToNextNight(gameId);
    } catch (error) {
      logger.error('[WerewolfVoteService] Error handling no votes', error, {
        module: 'WerewolfVoteService',
        function: 'handleNoVotes',
        gameId
      });
    }
  }

  /**
   * Execute hanging
   * @param {string} gameId - Game ID
   * @param {string} targetId - Target user ID
   * @param {Channel} discussionChannel - Discussion channel
   * @returns {Promise<void>}
   */
  async executeHanging(gameId, targetId, discussionChannel) {
    try {
      const gameResult = await werewolfGameService.werewolfGameRepository.findById(gameId);
      if (!gameResult.success) return;

      const game = gameResult.data;
      const target = game.players.find(p => p.userId === targetId);

      if (!target) return;

      // Kill player
      await werewolfGameService.killPlayer(gameId, targetId);

      await discussionChannel.send({
        embeds: [
          createInfoEmbed({
            title: MESSAGES.GAME_LOOP.HANGING_EXECUTED.title,
            description: MESSAGES.GAME_LOOP.HANGING_EXECUTED.description(`<@${targetId}>`),
            footer: { text: MESSAGES.GAME_LOOP.HANGING_EXECUTED.FOOTER }
          })
        ]
      });

      // Move to graveyard
      const { werewolfChannelService } = await import('./index.js');
      await werewolfChannelService.addPlayerToThread(
        game.guildId,
        gameId,
        targetId,
        'graveyardThread',
        discussionChannel.client
      );

      // Remove from wolf den if wolf
      if (this.isWolfRole(target.role)) {
        await werewolfChannelService.removePlayerFromThread(
          game.guildId,
          gameId,
          targetId,
          'wolvesThread',
          discussionChannel.client
        );
      }

      // Handle hunter death
      if (target.role === WEREWOLF_CONFIG.ROLES.HUNTER) {
        const { hunterHandler } = await import('../handlers/HunterHandler.js');
        await hunterHandler.handleHunterDeath(
          targetId,
          gameId,
          discussionChannel.client,
          discussionChannel
        );
      }

      // Check win condition
      const winResult = await werewolfGameService.checkWinCondition(gameId);
      if (winResult.success && winResult.winner) {
        await werewolfGameService.endGame(gameId, winResult.winner);
        return;
      }

      // Move to next night
      await this.advanceToNextNight(gameId);
    } catch (error) {
      logger.error('[WerewolfVoteService] Error executing hanging', error, {
        module: 'WerewolfVoteService',
        function: 'executeHanging',
        gameId,
        targetId
      });
    }
  }

  /**
   * Handle tie vote
   * @param {string} gameId - Game ID
   * @param {Array} candidates - Array of tied candidate user IDs
   * @param {Channel} discussionChannel - Discussion channel
   * @returns {Promise<void>}
   */
  async handleTieVote(gameId, candidates, discussionChannel) {
    try {
      const gameResult = await werewolfGameService.werewolfGameRepository.findById(gameId);
      if (!gameResult.success) return;

      const game = gameResult.data;
      const mayor = game.players.find(p => p.isMayor && p.isAlive);

      if (!mayor) {
        // No mayor - no one dies
        await discussionChannel.send({
          embeds: [
            createInfoEmbed({
              title: MESSAGES.GAME_LOOP.TIE_VOTE_NO_MAYOR.title,
              description: MESSAGES.GAME_LOOP.TIE_VOTE_NO_MAYOR.description(candidates.length)
            })
          ]
        });

        await this.advanceToNextNight(gameId);
        return;
      }

      // Mayor decides
      const candidateNames = candidates.map(id => `<@${id}>`).join(', ');
      await discussionChannel.send({
        embeds: [
          createWarningEmbed({
            title: MESSAGES.GAME_LOOP.TIE_VOTE_MAYOR_DECIDE.title,
            description: MESSAGES.GAME_LOOP.TIE_VOTE_MAYOR_DECIDE.description(
              candidates.length,
              candidateNames,
              `<@${mayor.userId}>`
            ),
            footer: { text: MESSAGES.GAME_LOOP.TIE_VOTE_MAYOR_DECIDE.FOOTER }
          })
        ]
      });

      // Wait for mayor decision
      const decisionMade = await delayWithSkip(
        WEREWOLF_CONFIG.TIMING.ACTION_DELAY * 5, // Placeholder
        async () => {
          const g = await werewolfGameService.werewolfGameRepository.findById(gameId);
          return g?.data?.mayorDecisionMade || false;
        }
      );

      if (!decisionMade) {
        // No decision - no one dies
        await this.advanceToNextNight(gameId);
        return;
      }

      // Get mayor decision and execute
      const updatedGame = await werewolfGameService.werewolfGameRepository.findById(gameId);
      if (updatedGame.success && updatedGame.data.mayorDecision) {
        await this.executeMayorDecision(gameId, updatedGame.data.mayorDecision, discussionChannel);
      } else {
        await this.advanceToNextNight(gameId);
      }
    } catch (error) {
      logger.error('[WerewolfVoteService] Error handling tie vote', error, {
        module: 'WerewolfVoteService',
        function: 'handleTieVote',
        gameId
      });
    }
  }

  /**
   * Execute mayor decision
   * @param {string} gameId - Game ID
   * @param {string|null} targetId - Target user ID (null to skip)
   * @param {Channel} discussionChannel - Discussion channel
   * @returns {Promise<void>}
   */
  async executeMayorDecision(gameId, targetId, discussionChannel) {
    try {
      if (!targetId) {
        // Mayor chose to skip
        await discussionChannel.send({
          embeds: [
            createInfoEmbed({
              description: MESSAGES.DAY_ACTION_HANDLERS.MAYOR_DECIDE.SKIP_DECISION.description
            })
          ]
        });

        await this.advanceToNextNight(gameId);
        return;
      }

      await this.executeHanging(gameId, targetId, discussionChannel);
    } catch (error) {
      logger.error('[WerewolfVoteService] Error executing mayor decision', error, {
        module: 'WerewolfVoteService',
        function: 'executeMayorDecision',
        gameId,
        targetId
      });
    }
  }

  /**
   * Handle mayor vote
   * @param {string} gameId - Game ID
   * @param {string} voterId - Voter user ID
   * @param {string} candidateId - Candidate user ID
   * @returns {Promise<{success: boolean, error?: string}>}
   */
  async handleMayorVote(gameId, voterId, candidateId) {
    try {
      // Validate voter
      const gameResult = await werewolfGameService.werewolfGameRepository.findById(gameId);
      if (!gameResult.success) {
        return gameResult;
      }

      const game = gameResult.data;
      const voter = game.players.find(p => p.userId === voterId && p.isAlive);

      if (!voter) {
        return { success: false, error: 'INVALID_VOTER' };
      }

      // Update vote
      const mayorVotes = new Map(game.mayorVotes || []);
      mayorVotes.set(voterId, candidateId);

      // Check if all players have voted
      const alivePlayers = game.players.filter(p => p.isAlive);
      const allVoted = alivePlayers.every(p => mayorVotes.has(p.userId));

      const updateResult = await werewolfGameService.updateMayorVotes(gameId, mayorVotes, allVoted);
      return updateResult;
    } catch (error) {
      logger.error('[WerewolfVoteService] Error handling mayor vote', error, {
        module: 'WerewolfVoteService',
        function: 'handleMayorVote',
        gameId,
        voterId
      });
      return { success: false, error: 'MAYOR_VOTE_FAILED' };
    }
  }

  /**
   * Handle hunter shooting
   * @param {string} gameId - Game ID
   * @param {string} hunterId - Hunter user ID
   * @param {string|null} targetId - Target user ID (null to skip)
   * @param {Client} client - Discord client
   * @returns {Promise<{success: boolean, error?: string}>}
   */
  async handleHunterShot(gameId, hunterId, targetId, client) {
    try {
      const gameResult = await werewolfGameService.werewolfGameRepository.findById(gameId);
      if (!gameResult.success) {
        return gameResult;
      }

      const game = gameResult.data;

      // Update hunter action
      const nightActions = {
        ...game.currentNightActions,
        hunterShot: targetId,
        hunterVoted: true
      };

      const updateResult = await werewolfGameService.updateNightActions(gameId, nightActions);
      if (!updateResult.success) {
        return updateResult;
      }

      if (targetId) {
        // Kill target
        await werewolfGameService.killPlayer(gameId, targetId);

        // Send announcement
        const discussionChannel = await client.channels.fetch(game.channelId);
        await discussionChannel.send({
          embeds: [
            createInfoEmbed({
              title: MESSAGES.GAME_LOOP.HUNTER_SHOT_ANNOUNCEMENT.title,
              description: MESSAGES.GAME_LOOP.HUNTER_SHOT_ANNOUNCEMENT.description(`<@${targetId}>`)
            })
          ]
        });

        // Move to graveyard
        const { werewolfChannelService } = await import('./index.js');
        await werewolfChannelService.addPlayerToThread(
          game.guildId,
          gameId,
          targetId,
          'graveyardThread',
          client
        );

        // Handle recursive hunter death
        const target = game.players.find(p => p.userId === targetId);
        if (target && target.role === WEREWOLF_CONFIG.ROLES.HUNTER) {
          const { hunterHandler } = await import('../handlers/HunterHandler.js');
          await hunterHandler.handleHunterDeath(targetId, gameId, client, discussionChannel);
        }
      }

      return { success: true };
    } catch (error) {
      logger.error('[WerewolfVoteService] Error handling hunter shot', error, {
        module: 'WerewolfVoteService',
        function: 'handleHunterShot',
        gameId,
        hunterId
      });
      return { success: false, error: 'HUNTER_SHOT_FAILED' };
    }
  }

  /**
   * Advance to next night
   * @param {string} gameId - Game ID
   * @returns {Promise<void>}
   */
  async advanceToNextNight(gameId) {
    try {
      const gameResult = await werewolfGameService.werewolfGameRepository.findById(gameId);
      if (!gameResult.success) return;

      const nextDayNumber = gameResult.data.dayNumber + 1;

      await werewolfGameService.updateGamePhase(gameId, `night-${nextDayNumber}`);
      await werewolfGameService.updateGameStatus(gameId, 'night');

      // Start next night
      setTimeout(async () => {
        // Note: This would need client reference in real implementation
        // const { werewolfNightService } = await import('./WerewolfNightService.js');
        // await werewolfNightService.startNightPhase(gameId, client);
      }, WEREWOLF_CONFIG.TIMING.PHASE_TRANSITION_DELAY);
    } catch (error) {
      logger.error('[WerewolfVoteService] Error advancing to next night', error, {
        module: 'WerewolfVoteService',
        function: 'advanceToNextNight',
        gameId
      });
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

export const werewolfVoteService = new WerewolfVoteService();
