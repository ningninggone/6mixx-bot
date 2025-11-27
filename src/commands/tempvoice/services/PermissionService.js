/**
 * PermissionService - Permission Management Layer
 * Handles Discord channel permission operations
 * Singleton pattern for efficiency
 */

import { PermissionFlagsBits } from 'discord.js';
import { logger } from '../../../utils/logger.js';

class PermissionService {
  /**
   * Apply lock state to channel (deny @everyone, allow owner + trusted)
   * @param {Object} channel - Discord voice channel
   * @param {string} ownerId - Owner user ID
   * @param {string[]} trustedUserIds - Trusted user IDs
   * @param {string[]} trustedRoleIds - Trusted role IDs
   * @returns {Promise<{ success: boolean, error?: string }>}
   */
  async applyLockState(channel, ownerId, trustedUserIds = [], trustedRoleIds = []) {
    try {
      if (!channel?.permissionOverwrites) {
        return { success: false, error: 'Invalid channel' };
      }

      const overwrites = [];

      // Deny everyone connect
      overwrites.push({
        id: channel.guild.roles.everyone.id,
        deny: [PermissionFlagsBits.Connect]
      });

      // Allow owner connect
      overwrites.push({
        id: ownerId,
        allow: [PermissionFlagsBits.Connect]
      });

      // Allow trusted roles (filter out invalid/cached roles)
      for (const roleId of trustedRoleIds) {
        if (!roleId || typeof roleId !== 'string') continue;
        // Check if role exists and is cached
        if (channel.guild.roles.cache.has(roleId)) {
          overwrites.push({
            id: roleId,
            allow: [PermissionFlagsBits.Connect]
          });
        }
      }

      // Allow trusted users (filter out invalid/cached users)
      for (const userId of trustedUserIds) {
        if (!userId || typeof userId !== 'string') continue;
        // Check if user exists and is cached in guild
        if (channel.guild.members.cache.has(userId)) {
          overwrites.push({
            id: userId,
            allow: [PermissionFlagsBits.Connect]
          });
        }
      }

      await channel.permissionOverwrites.set(overwrites);

      return { success: true };
    } catch (error) {
      logger.error('[PermissionService] Error applying lock state', error, {
        module: 'PermissionService',
        function: 'applyLockState',
        channel: channel?.id,
        ownerId
      });
      return {
        success: false,
        error: 'Failed to apply permissions'
      };
    }
  }

  /**
   * Apply unlock state to channel (clear all permission overwrites)
   * @param {Object} channel - Discord voice channel
   * @returns {Promise<{ success: boolean, error?: string }>}
   */
  async applyUnlockState(channel) {
    try {
      if (!channel?.permissionOverwrites) {
        return { success: false, error: 'Invalid channel' };
      }

      await channel.permissionOverwrites.set([]);

      return { success: true };
    } catch (error) {
      logger.error('[PermissionService] Error applying unlock state', error, {
        module: 'PermissionService',
        function: 'applyUnlockState',
        channel: channel?.id
      });
      return {
        success: false,
        error: 'Failed to clear permissions'
      };
    }
  }

  /**
   * Allow specific users/roles to connect
   * @param {Object} channel - Discord voice channel
   * @param {string[]} ids - User/role IDs to allow
   * @returns {Promise<{ success: boolean, error?: string }>}
   */
  async allowTrusted(channel, ids) {
    try {
      if (!channel?.permissionOverwrites) {
        return { success: false, error: 'Invalid channel' };
      }

      // Filter valid IDs
      const validIds = ids.filter(id => id && typeof id === 'string');
      if (validIds.length === 0) {
        return { success: true };
      }

      // Use Promise.all to edit permissions in parallel (faster than sequential)
      // This also handles existing overwrites correctly by updating them
      await Promise.all(
        validIds.map(id =>
          channel.permissionOverwrites.edit(id, { Connect: true }).catch(() => {
            // Ignore errors for invalid IDs
          })
        )
      );

      return { success: true };
    } catch (error) {
      logger.error('[PermissionService] Error allowing trusted', error, {
        module: 'PermissionService',
        function: 'allowTrusted',
        channel: channel?.id
      });
      return {
        success: false,
        error: 'Failed to allow trusted'
      };
    }
  }

  /**
   * Remove allow permission for specific users/roles
   * @param {Object} channel - Discord voice channel
   * @param {string[]} ids - User/role IDs to remove
   * @returns {Promise<{ success: boolean, error?: string }>}
   */
  async removeTrusted(channel, ids) {
    try {
      if (!channel?.permissionOverwrites) {
        return { success: false, error: 'Invalid channel' };
      }

      // Filter valid IDs
      const validIds = ids.filter(id => id && typeof id === 'string');
      if (validIds.length === 0) {
        return { success: true };
      }

      // Use Promise.all to edit permissions in parallel (faster than sequential)
      await Promise.all(
        validIds.map(id =>
          channel.permissionOverwrites.edit(id, { Connect: null }).catch(() => {
            // Ignore errors for non-existent overwrites
          })
        )
      );

      return { success: true };
    } catch (error) {
      logger.error('[PermissionService] Error removing trusted', error, {
        module: 'PermissionService',
        function: 'removeTrusted',
        channel: channel?.id
      });
      return {
        success: false,
        error: 'Failed to remove trusted'
      };
    }
  }
}

// Singleton instance
const permissionService = new PermissionService();
export default permissionService;
