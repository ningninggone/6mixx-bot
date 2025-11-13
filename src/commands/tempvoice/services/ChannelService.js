/**
 * ChannelService - Discord Channel Operations Layer
 * Handles Discord channel creation and management
 * Singleton pattern for efficiency
 */

import { ChannelType, PermissionFlagsBits } from 'discord.js';

class ChannelService {
  /**
   * Create lobby channel in category
   * @param {Object} guild - Discord guild
   * @param {string} categoryId - Category ID
   * @returns {Promise<{ success: boolean, data?: Object, error?: string }>}
   */
  async createLobbyChannel(guild, categoryId) {
    try {
      const channel = await guild.channels.create({
        name: 'Ấn Để Tạo Phòng',
        type: ChannelType.GuildVoice,
        parent: categoryId
      });

      return {
        success: true,
        data: channel
      };
    } catch (error) {
      console.error('❌ [ChannelService] Error creating lobby channel:', error);
      return {
        success: false,
        error: 'Failed to create lobby channel'
      };
    }
  }

  /**
   * Create temp voice channel
   * @param {Object} guild - Discord guild
   * @param {string} name - Channel name
   * @param {string} categoryId - Category ID
   * @param {string} ownerId - Owner user ID
   * @param {number} userLimit - User limit (0 = unlimited)
   * @returns {Promise<{ success: boolean, data?: Object, error?: string }>}
   */
  async createTempVoiceChannel(guild, name, categoryId, ownerId, userLimit = 0) {
    try {
      const channel = await guild.channels.create({
        name,
        type: ChannelType.GuildVoice,
        parent: categoryId || null,
        userLimit: typeof userLimit === 'number' ? userLimit : 0,
        permissionOverwrites: [
          {
            id: ownerId,
            allow: [PermissionFlagsBits.Connect, PermissionFlagsBits.ManageChannels]
          }
        ]
      });

      return {
        success: true,
        data: channel
      };
    } catch (error) {
      console.error('❌ [ChannelService] Error creating temp voice channel:', error);
      return {
        success: false,
        error: 'Failed to create channel'
      };
    }
  }

  /**
   * Fetch channel by ID
   * @param {Object} client - Discord client
   * @param {string} channelId - Channel ID
   * @returns {Promise<{ success: boolean, data?: Object, error?: string }>}
   */
  async fetchChannel(client, channelId) {
    try {
      const channel = await client.channels.fetch(channelId).catch(() => null);

      if (!channel) {
        return {
          success: false,
          error: 'Channel not found'
        };
      }

      return {
        success: true,
        data: channel
      };
    } catch (error) {
      console.error('❌ [ChannelService] Error fetching channel:', error);
      return {
        success: false,
        error: 'Failed to fetch channel'
      };
    }
  }

  /**
   * Set channel name
   * @param {Object} channel - Discord channel
   * @param {string} name - New name
   * @returns {Promise<{ success: boolean, error?: string }>}
   */
  async setChannelName(channel, name) {
    try {
      await channel.setName(name);
      return { success: true };
    } catch (error) {
      console.error('❌ [ChannelService] Error setting channel name:', error);
      return {
        success: false,
        error: 'Failed to set name'
      };
    }
  }

  /**
   * Set channel user limit
   * @param {Object} channel - Discord channel
   * @param {number} limit - User limit
   * @returns {Promise<{ success: boolean, error?: string }>}
   */
  async setUserLimit(channel, limit) {
    try {
      await channel.setUserLimit(limit);
      return { success: true };
    } catch (error) {
      console.error('❌ [ChannelService] Error setting user limit:', error);
      return {
        success: false,
        error: 'Failed to set limit'
      };
    }
  }

  /**
   * Delete channel
   * @param {Object} channel - Discord channel
   * @returns {Promise<{ success: boolean, error?: string }>}
   */
  async deleteChannel(channel) {
    try {
      await channel.delete();
      return { success: true };
    } catch (error) {
      console.error('❌ [ChannelService] Error deleting channel:', error);
      return {
        success: false,
        error: 'Failed to delete channel'
      };
    }
  }
}

// Singleton instance
const channelService = new ChannelService();
export default channelService;

