import { ChannelType } from 'discord.js';
import { hasAdministratorPermission } from '../../../utils/checkPermissions.js';

/**
 * ValidationService - Input validation logic
 * Singleton pattern
 */
class ValidationService {
  /**
   * Validate administrator permission
   * @param {Object} member - Discord member
   * @returns {{success: boolean, error?: string}}
   */
  validateAdminPermission(member) {
    if (!hasAdministratorPermission(member)) {
      return {
        success: false,
        error: 'PERMISSION_DENIED'
      };
    }
    return { success: true };
  }

  /**
   * Validate channel IDs array
   * @param {string[]} channelIds - Array of channel IDs
   * @returns {{success: boolean, error?: string}}
   */
  validateChannelIds(channelIds) {
    if (!Array.isArray(channelIds) || channelIds.length === 0) {
      return {
        success: false,
        error: 'MISSING_CHANNELS'
      };
    }
    return { success: true };
  }

  /**
   * Validate channels exist and are correct type
   * @param {Object} client - Discord client
   * @param {string[]} channelIds - Array of channel IDs
   * @param {string} guildId - Guild ID
   * @returns {Promise<{success: boolean, channels?: Array, invalidIds?: Array, error?: string}>}
   */
  async validateChannels(client, channelIds, guildId) {
    const channels = [];
    const invalidIds = [];

    for (const channelId of channelIds) {
      try {
        const channel = await client.channels.fetch(channelId);

        // Check channel belongs to guild
        if (!channel.guild || channel.guild.id !== guildId) {
          invalidIds.push(channelId);
          continue;
        }

        // Check channel type (Text or Announcement)
        if (
          channel.type !== ChannelType.GuildText &&
          channel.type !== ChannelType.GuildAnnouncement
        ) {
          invalidIds.push(channelId);
          continue;
        }

        channels.push(channel);
      } catch {
        invalidIds.push(channelId);
      }
    }

    if (invalidIds.length > 0) {
      return {
        success: false,
        error: 'INVALID_CHANNELS',
        invalidIds
      };
    }

    return { success: true, channels };
  }

  /**
   * Validate bot has required permissions in channels
   * @param {Object} client - Discord client
   * @param {Array} channels - Discord channel objects
   * @returns {{success: boolean, missingPerms?: Array, error?: string}}
   */
  validateBotPermissions(client, channels) {
    const missingPermsChannels = [];

    for (const channel of channels) {
      const botPermissions = channel.permissionsFor(client.user);

      if (!botPermissions.has(['ManageMessages', 'SendMessages', 'ViewChannel'])) {
        missingPermsChannels.push(`<#${channel.id}>`);
      }
    }

    if (missingPermsChannels.length > 0) {
      return {
        success: false,
        error: 'MISSING_BOT_PERMISSIONS',
        missingPerms: missingPermsChannels
      };
    }

    return { success: true };
  }
}

export const validationService = new ValidationService();

