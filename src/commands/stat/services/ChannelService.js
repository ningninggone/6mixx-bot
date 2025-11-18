/**
 * Channel Service for Stat Module
 * Handles Discord channel operations
 */

import { ChannelType } from 'discord.js';
import { updateNumberInChannelName } from '../utils/helpers.js';
import guildRepository from '../repositories/GuildRepository.js';
import { logger } from '../../../utils/logger.js';

class ChannelService {
  /**
   * Create stat voice channel
   * @param {Object} category - Discord category channel
   * @param {string} name - Channel name
   * @returns {Promise<{ success: boolean, data?: Object, error?: string }>}
   */
  async createStatChannel(category, name) {
    try {
      const channel = await category.children.create({
        name,
        type: ChannelType.GuildVoice
      });

      return {
        success: true,
        data: channel
      };
    } catch (error) {
      logger.error('❌ [ChannelService] Error creating stat channel', error, {
        module: 'ChannelService',
        function: 'createStatChannel'
      });
      return {
        success: false,
        error: 'Failed to create stat channel'
      };
    }
  }

  /**
   * Update stat channel name with new count
   * @param {Object} channel - Discord voice channel
   * @param {number} count - New count
   * @returns {Promise<{ success: boolean, error?: string }>}
   */
  async updateStatChannelName(channel, count) {
    try {
      const newName = updateNumberInChannelName(channel.name, count);

      if (channel.name !== newName) {
        await channel.setName(newName);
      }

      return { success: true };
    } catch (error) {
      logger.error('❌ [ChannelService] Error updating stat channel name', error, {
        module: 'ChannelService',
        function: 'updateStatChannelName',
        channelId: channel?.id
      });
      return {
        success: false,
        error: 'Failed to update stat channel name'
      };
    }
  }

  /**
   * Delete stat channel
   * @param {Object} channel - Discord voice channel
   * @returns {Promise<{ success: boolean, error?: string }>}
   */
  async deleteChannel(channel) {
    try {
      await channel.delete();
      return { success: true };
    } catch (error) {
      logger.error('❌ [ChannelService] Error deleting channel', error, {
        module: 'ChannelService',
        function: 'deleteChannel',
        channelId: channel?.id
      });
      return {
        success: false,
        error: 'Failed to delete channel'
      };
    }
  }

  /**
   * Delete old stat channels from config
   * @param {Object} client - Discord client
   * @param {Object} config - Stat config with channel IDs
   * @returns {Promise<string[]>} Array of deleted channel descriptions
   */
  async deleteOldChannels(client, config) {
    const deletedChannels = [];

    // Delete member stat channel
    if (config?.memberStatChannelId) {
      try {
        const channel = await client.channels.fetch(config.memberStatChannelId).catch(() => null);
        if (channel) {
          await this.deleteChannel(channel);
          deletedChannels.push('Member stat channel');
        }
      } catch (error) {
        logger.error('❌ [ChannelService] Error deleting member stat channel', error, {
          module: 'ChannelService',
          function: 'deleteOldChannels',
          channelId: config.memberStatChannelId
        });
      }
    }

    // Delete all role stat channels
    if (config?.roleStats && config.roleStats.length > 0) {
      for (const roleStat of config.roleStats) {
        try {
          const channel = await client.channels.fetch(roleStat.channelId).catch(() => null);
          if (channel) {
            await this.deleteChannel(channel);
            deletedChannels.push(`Role stat channel (${roleStat.roleId})`);
          }
        } catch (error) {
          logger.error(
            `❌ [ChannelService] Error deleting role stat channel ${roleStat.channelId}`,
            error,
            {
              module: 'ChannelService',
              function: 'deleteOldChannels',
              channelId: roleStat.channelId,
              roleId: roleStat.roleId
            }
          );
        }
      }
    }

    return deletedChannels;
  }

  /**
   * Update member stat channel (or create if doesn't exist)
   * @param {Object} client - Discord client
   * @param {string} guildId - Guild ID
   * @param {Object} category - Category channel
   * @param {number} memberCount - Member count
   * @param {string|null} existingChannelId - Existing channel ID or null
   * @returns {Promise<{ success: boolean, isNew: boolean, error?: string }>}
   */
  async updateMemberStatChannel(client, guildId, category, memberCount, existingChannelId) {
    try {
      let channel = null;

      // Try to fetch existing channel
      if (existingChannelId) {
        channel = await client.channels.fetch(existingChannelId).catch(() => null);
      }

      if (channel) {
        // Update existing channel
        const updateResult = await this.updateStatChannelName(channel, memberCount);
        if (!updateResult.success) {
          return updateResult;
        }

        return {
          success: true,
          isNew: false
        };
      } else {
        // Create new channel
        const createResult = await this.createStatChannel(category, `Thành viên: ${memberCount}`);
        if (!createResult.success) {
          return createResult;
        }

        // Save to config
        await guildRepository.saveStatConfig(guildId, {
          memberStatChannelId: createResult.data.id
        });

        return {
          success: true,
          isNew: true
        };
      }
    } catch (error) {
      logger.error('❌ [ChannelService] Error updating member stat channel', error, {
        module: 'ChannelService',
        function: 'updateMemberStatChannel'
      });
      return {
        success: false,
        error: 'Failed to update member stat channel'
      };
    }
  }

  /**
   * Update role stat channel (or create if doesn't exist)
   * @param {Object} client - Discord client
   * @param {string} guildId - Guild ID
   * @param {Object} category - Category channel
   * @param {Object} role - Discord role
   * @param {number} memberCount - Member count in role
   * @param {string|null} existingChannelId - Existing channel ID or null
   * @returns {Promise<{ success: boolean, isNew: boolean, error?: string }>}
   */
  async updateRoleStatChannel(client, guildId, category, role, memberCount, existingChannelId) {
    try {
      let channel = null;

      // Try to fetch existing channel
      if (existingChannelId) {
        channel = await client.channels.fetch(existingChannelId).catch(() => null);
      }

      if (channel) {
        // Update existing channel
        const updateResult = await this.updateStatChannelName(channel, memberCount);
        if (!updateResult.success) {
          return updateResult;
        }

        return {
          success: true,
          isNew: false
        };
      } else {
        // Create new channel
        const createResult = await this.createStatChannel(category, `${role.name}: ${memberCount}`);
        if (!createResult.success) {
          return createResult;
        }

        // Add to config
        await guildRepository.addRoleStat(guildId, role.id, createResult.data.id);

        return {
          success: true,
          isNew: true
        };
      }
    } catch (error) {
      logger.error('❌ [ChannelService] Error updating role stat channel', error, {
        module: 'ChannelService',
        function: 'updateRoleStatChannel',
        roleId: role?.id
      });
      return {
        success: false,
        error: 'Failed to update role stat channel'
      };
    }
  }
}

// Singleton instance
const channelService = new ChannelService();
export default channelService;
