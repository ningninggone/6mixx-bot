import { werewolfGameRepository } from '../repositories/index.js';
import { createGameChannels, manageThreadMember, cleanupGameThreads } from '../utils/helpers.js';
import { WEREWOLF_CONFIG } from '../utils/config.js';
import { logger } from '../../../utils/logger.js';

/**
 * WerewolfChannelService - Channel and thread management
 * Singleton pattern
 *
 * Responsibilities:
 * - Channel/thread creation for games
 * - Permission management
 * - Member management in threads
 * - Channel cleanup
 */
class WerewolfChannelService {
  /**
   * Create game channels and threads
   * @param {string} guildId - Discord guild ID
   * @param {string} gameId - Game ID
   * @param {string} discussionChannelId - Discussion channel ID
   * @param {Client} client - Discord client
   * @returns {Promise<{success: boolean, data?: Object, error?: string}>}
   */
  async createGameChannels(guildId, gameId, discussionChannelId, client) {
    try {
      // Get game data
      const gameResult = await werewolfGameRepository.findById(gameId);
      if (!gameResult.success) {
        return gameResult;
      }

      const guild = await client.guilds.fetch(guildId);
      const threads = await createGameChannels(guild, gameResult.data, discussionChannelId);

      // Update game with created threads
      const updateResult = await werewolfGameRepository.update(gameId, {
        createdThreads: threads
      });

      if (!updateResult.success) {
        return updateResult;
      }

      return { success: true, data: threads };
    } catch (error) {
      logger.error('[WerewolfChannelService] Error creating game channels', error, {
        module: 'WerewolfChannelService',
        function: 'createGameChannels',
        guildId,
        gameId
      });
      return { success: false, error: 'CHANNEL_CREATION_FAILED' };
    }
  }

  /**
   * Add player to thread
   * @param {string} guildId - Discord guild ID
   * @param {string} gameId - Game ID
   * @param {string} userId - User ID
   * @param {string} threadType - 'graveyardThread' or 'wolvesThread'
   * @param {Client} client - Discord client
   * @returns {Promise<{success: boolean, error?: string}>}
   */
  async addPlayerToThread(guildId, gameId, userId, threadType, client) {
    try {
      // Get game data
      const gameResult = await werewolfGameRepository.findById(gameId);
      if (!gameResult.success) {
        return gameResult;
      }

      const guild = await client.guilds.fetch(guildId);
      await manageThreadMember(guild, gameResult.data.createdThreads, userId, 'add', threadType);

      return { success: true };
    } catch (error) {
      logger.error('[WerewolfChannelService] Error adding player to thread', error, {
        module: 'WerewolfChannelService',
        function: 'addPlayerToThread',
        gameId,
        userId,
        threadType
      });
      return { success: false, error: 'THREAD_MEMBER_ADD_FAILED' };
    }
  }

  /**
   * Remove player from thread
   * @param {string} guildId - Discord guild ID
   * @param {string} gameId - Game ID
   * @param {string} userId - User ID
   * @param {string} threadType - 'graveyardThread' or 'wolvesThread'
   * @param {Client} client - Discord client
   * @returns {Promise<{success: boolean, error?: string}>}
   */
  async removePlayerFromThread(guildId, gameId, userId, threadType, client) {
    try {
      // Get game data
      const gameResult = await werewolfGameRepository.findById(gameId);
      if (!gameResult.success) {
        return gameResult;
      }

      const guild = await client.guilds.fetch(guildId);
      await manageThreadMember(guild, gameResult.data.createdThreads, userId, 'remove', threadType);

      return { success: true };
    } catch (error) {
      logger.error('[WerewolfChannelService] Error removing player from thread', error, {
        module: 'WerewolfChannelService',
        function: 'removePlayerFromThread',
        gameId,
        userId,
        threadType
      });
      return { success: false, error: 'THREAD_MEMBER_REMOVE_FAILED' };
    }
  }

  /**
   * Set channel permissions for alive players
   * @param {string} guildId - Discord guild ID
   * @param {string} channelId - Channel ID
   * @param {Array} alivePlayers - Array of alive players
   * @param {Client} client - Discord client
   * @returns {Promise<{success: boolean, error?: string}>}
   */
  async setAlivePlayerPermissions(guildId, channelId, alivePlayers, client) {
    try {
      const guild = await client.guilds.fetch(guildId);
      const channel = await guild.channels.fetch(channelId);

      // Set permissions for alive players
      for (const player of alivePlayers) {
        await channel.permissionOverwrites
          .edit(player.userId, {
            SendMessages: true,
            Speak: true
          })
          .catch(() => {});
      }

      return { success: true };
    } catch (error) {
      logger.error('[WerewolfChannelService] Error setting alive player permissions', error, {
        module: 'WerewolfChannelService',
        function: 'setAlivePlayerPermissions',
        channelId
      });
      return { success: false, error: 'PERMISSION_UPDATE_FAILED' };
    }
  }

  /**
   * Set channel permissions for dead players
   * @param {string} guildId - Discord guild ID
   * @param {string} channelId - Channel ID
   * @param {Array} deadPlayers - Array of dead players
   * @param {Client} client - Discord client
   * @returns {Promise<{success: boolean, error?: string}>}
   */
  async setDeadPlayerPermissions(guildId, channelId, deadPlayers, client) {
    try {
      const guild = await client.guilds.fetch(guildId);
      const channel = await guild.channels.fetch(channelId);

      // Set permissions for dead players
      for (const player of deadPlayers) {
        await channel.permissionOverwrites
          .edit(player.userId, {
            SendMessages: false,
            Speak: false
          })
          .catch(() => {});
      }

      return { success: true };
    } catch (error) {
      logger.error('[WerewolfChannelService] Error setting dead player permissions', error, {
        module: 'WerewolfChannelService',
        function: 'setDeadPlayerPermissions',
        channelId
      });
      return { success: false, error: 'PERMISSION_UPDATE_FAILED' };
    }
  }

  /**
   * Mute player in discussion channel
   * @param {string} guildId - Discord guild ID
   * @param {string} channelId - Discussion channel ID
   * @param {string} userId - User ID to mute
   * @param {Client} client - Discord client
   * @returns {Promise<{success: boolean, error?: string}>}
   */
  async mutePlayerInDiscussion(guildId, channelId, userId, client) {
    try {
      const guild = await client.guilds.fetch(guildId);
      const channel = await guild.channels.fetch(channelId);

      await channel.permissionOverwrites.edit(userId, {
        SendMessages: false
      });

      return { success: true };
    } catch (error) {
      logger.error('[WerewolfChannelService] Error muting player', error, {
        module: 'WerewolfChannelService',
        function: 'mutePlayerInDiscussion',
        channelId,
        userId
      });
      return { success: false, error: 'MUTE_FAILED' };
    }
  }

  /**
   * Unmute player in discussion channel
   * @param {string} guildId - Discord guild ID
   * @param {string} channelId - Discussion channel ID
   * @param {string} userId - User ID to unmute
   * @param {Client} client - Discord client
   * @returns {Promise<{success: boolean, error?: string}>}
   */
  async unmutePlayerInDiscussion(guildId, channelId, userId, client) {
    try {
      const guild = await client.guilds.fetch(guildId);
      const channel = await guild.channels.fetch(channelId);

      await channel.permissionOverwrites.edit(userId, {
        SendMessages: true
      });

      return { success: true };
    } catch (error) {
      logger.error('[WerewolfChannelService] Error unmuting player', error, {
        module: 'WerewolfChannelService',
        function: 'unmutePlayerInDiscussion',
        channelId,
        userId
      });
      return { success: false, error: 'UNMUTE_FAILED' };
    }
  }

  /**
   * Mute dead player in discussion channel (dead permissions)
   * @param {string} guildId - Discord guild ID
   * @param {string} channelId - Discussion channel ID
   * @param {string} userId - User ID to mute
   * @param {Client} client - Discord client
   * @returns {Promise<{success: boolean, error?: string}>}
   */
  async muteDeadPlayerInDiscussion(guildId, channelId, userId, client) {
    try {
      const guild = await client.guilds.fetch(guildId);
      const channel = await guild.channels.fetch(channelId);

      await channel.permissionOverwrites.edit(userId, WEREWOLF_CONFIG.PERMISSIONS.DISCUSSION_DEAD);

      return { success: true };
    } catch (error) {
      logger.error('[WerewolfChannelService] Error muting dead player', error, {
        module: 'WerewolfChannelService',
        function: 'muteDeadPlayerInDiscussion',
        channelId,
        userId
      });
      return { success: false, error: 'MUTE_DEAD_FAILED' };
    }
  }

  /**
   * Cleanup game channels and threads
   * @param {string} guildId - Discord guild ID
   * @param {string} gameId - Game ID
   * @param {boolean} archiveOnly - Archive only or delete completely
   * @param {Client} client - Discord client
   * @returns {Promise<{success: boolean, error?: string}>}
   */
  async cleanupGameChannels(guildId, gameId, archiveOnly = true, client) {
    try {
      // Get game data
      const gameResult = await werewolfGameRepository.findById(gameId);
      if (!gameResult.success) {
        return gameResult;
      }

      const guild = await client.guilds.fetch(guildId);
      await cleanupGameThreads(guild, gameResult.data.createdThreads, archiveOnly);

      return { success: true };
    } catch (error) {
      logger.error('[WerewolfChannelService] Error cleaning up channels', error, {
        module: 'WerewolfChannelService',
        function: 'cleanupGameChannels',
        gameId
      });
      return { success: false, error: 'CLEANUP_FAILED' };
    }
  }

  /**
   * Get discussion channel
   * @param {string} guildId - Discord guild ID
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
      logger.error('[WerewolfChannelService] Error getting discussion channel', error, {
        module: 'WerewolfChannelService',
        function: 'getDiscussionChannel',
        channelId
      });
      return { success: false, error: 'CHANNEL_NOT_FOUND' };
    }
  }

  /**
   * Get wolf den thread
   * @param {string} guildId - Discord guild ID
   * @param {string} gameId - Game ID
   * @param {Client} client - Discord client
   * @returns {Promise<{success: boolean, data?: Channel, error?: string}>}
   */
  async getWolfDenThread(guildId, gameId, client) {
    try {
      // Get game data
      const gameResult = await werewolfGameRepository.findById(gameId);
      if (!gameResult.success) {
        return gameResult;
      }

      const guild = await client.guilds.fetch(guildId);
      const threadId = gameResult.data.createdThreads?.wolvesThread;

      if (!threadId) {
        return { success: false, error: 'THREAD_NOT_FOUND' };
      }

      const thread = await guild.channels.fetch(threadId);

      return { success: true, data: thread };
    } catch (error) {
      logger.error('[WerewolfChannelService] Error getting wolf den thread', error, {
        module: 'WerewolfChannelService',
        function: 'getWolfDenThread',
        gameId
      });
      return { success: false, error: 'THREAD_NOT_FOUND' };
    }
  }
}

export const werewolfChannelService = new WerewolfChannelService();
