/**
 * Stat Service for Stat Module
 * Business logic for statistics calculations and updates
 */

import { ChannelType } from 'discord.js';
import { countHumanMembers, countHumanMembersInRole } from '../utils/helpers.js';
import guildRepository from '../repositories/GuildRepository.js';
import { logger } from '../../../utils/logger.js';

class StatService {
  /**
   * Calculate total members (excluding bots)
   * @param {Object} guild - Discord guild
   * @returns {Promise<{ success: boolean, data?: number, error?: string }>}
   */
  async calculateMemberCount(guild) {
    try {
      await guild.members.fetch().catch(() => {});
      const count = countHumanMembers(guild);

      return {
        success: true,
        data: count
      };
    } catch (error) {
      logger.error('❌ [StatService] Error calculating member count', error, {
        module: 'StatService',
        function: 'calculateMemberCount'
      });
      return {
        success: false,
        error: 'Failed to calculate member count'
      };
    }
  }

  /**
   * Calculate members in a role (excluding bots)
   * @param {Object} guild - Discord guild
   * @param {Object} role - Discord role
   * @returns {Promise<{ success: boolean, data?: number, error?: string }>}
   */
  async calculateRoleMemberCount(guild, role) {
    try {
      await guild.members.fetch().catch(() => {});
      const count = countHumanMembersInRole(role);

      return {
        success: true,
        data: count
      };
    } catch (error) {
      logger.error('❌ [StatService] Error calculating role member count', error, {
        module: 'StatService',
        function: 'calculateRoleMemberCount'
      });
      return {
        success: false,
        error: 'Failed to calculate role member count'
      };
    }
  }

  /**
   * Update all stat channels for a guild
   * @param {Object} client - Discord client
   * @param {string} guildId - Guild ID
   * @returns {Promise<{ success: boolean, updated?: number, error?: string }>}
   */
  async updateAllStatChannels(client, guildId) {
    try {
      const guild = client.guilds.cache.get(guildId);
      if (!guild) {
        return {
          success: false,
          error: 'Guild not found'
        };
      }

      const configResult = await guildRepository.getStatConfig(guildId);
      if (!configResult.success || !configResult.data) {
        return {
          success: false,
          error: 'No stat config found'
        };
      }

      const config = configResult.data;
      let updatedCount = 0;

      // Update member stat channel
      if (config.memberStatChannelId) {
        const updated = await this.updateMemberStatChannelById(
          client,
          guildId,
          config.memberStatChannelId
        );
        if (updated) updatedCount++;
      }

      // Update all role stat channels
      if (config.roleStats && config.roleStats.length > 0) {
        for (const roleStat of config.roleStats) {
          const updated = await this.updateRoleStatChannelById(
            client,
            guildId,
            roleStat.roleId,
            roleStat.channelId
          );
          if (updated) updatedCount++;
        }
      }

      return {
        success: true,
        data: updatedCount
      };
    } catch (error) {
      logger.error('❌ [StatService] Error updating all stat channels', error, {
        module: 'StatService',
        function: 'updateAllStatChannels'
      });
      return {
        success: false,
        error: 'Failed to update stat channels'
      };
    }
  }

  /**
   * Update member stat channel by ID
   * @param {Object} client - Discord client
   * @param {string} guildId - Guild ID
   * @param {string} channelId - Channel ID
   * @returns {Promise<boolean>} True if updated successfully
   */
  async updateMemberStatChannelById(client, guildId, channelId) {
    try {
      const guild = client.guilds.cache.get(guildId);
      if (!guild) return false;

      const channel = await client.channels.fetch(channelId).catch(() => null);
      if (!channel) {
        // Channel deleted, clean up config
        await guildRepository.clearMemberStatChannel(guildId);
        return false;
      }

      if (channel.type !== ChannelType.GuildVoice) {
        await guildRepository.clearMemberStatChannel(guildId);
        return false;
      }

      const countResult = await this.calculateMemberCount(guild);
      if (!countResult.success) return false;

      const { updateNumberInChannelName } = await import('../utils/helpers.js');
      const newName = updateNumberInChannelName(channel.name, countResult.data);

      if (channel.name !== newName) {
        await channel.setName(newName);
      }

      return true;
    } catch (error) {
      logger.error('❌ [StatService] Error updating member stat channel', error, {
        module: 'StatService',
        function: 'updateMemberStatChannelById',
        channelId
      });
      return false;
    }
  }

  /**
   * Update role stat channel by ID
   * @param {Object} client - Discord client
   * @param {string} guildId - Guild ID
   * @param {string} roleId - Role ID
   * @param {string} channelId - Channel ID
   * @returns {Promise<boolean>} True if updated successfully
   */
  async updateRoleStatChannelById(client, guildId, roleId, channelId) {
    try {
      const guild = client.guilds.cache.get(guildId);
      if (!guild) return false;

      const channel = await client.channels.fetch(channelId).catch(() => null);
      if (!channel) {
        // Channel deleted, clean up config
        await guildRepository.removeRoleStat(guildId, roleId);
        return false;
      }

      if (channel.type !== ChannelType.GuildVoice) {
        await guildRepository.removeRoleStat(guildId, roleId);
        return false;
      }

      const role = guild.roles.cache.get(roleId);
      if (!role) {
        // Role deleted, clean up config
        await guildRepository.removeRoleStat(guildId, roleId);
        return false;
      }

      const countResult = await this.calculateRoleMemberCount(guild, role);
      if (!countResult.success) return false;

      const { updateNumberInChannelName } = await import('../utils/helpers.js');
      const newName = updateNumberInChannelName(channel.name, countResult.data);

      if (channel.name !== newName) {
        await channel.setName(newName);
      }

      return true;
    } catch (error) {
      logger.error('❌ [StatService] Error updating role stat channel', error, {
        module: 'StatService',
        function: 'updateRoleStatChannelById',
        roleId,
        channelId
      });
      return false;
    }
  }
}

// Singleton instance
const statService = new StatService();
export default statService;
