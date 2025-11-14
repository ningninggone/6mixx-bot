import { ChannelType } from 'discord.js';
import { hasAdministratorPermission } from '../../../utils/checkPermissions.js';
import { COIN_CONFIG } from '../../../config/coin.js';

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
      return { success: false, error: 'PERMISSION_DENIED' };
    }
    return { success: true };
  }

  /**
   * Validate amount is valid integer
   * @param {any} amount - Amount to validate
   * @param {number} min - Minimum value
   * @param {number} max - Maximum value (optional)
   * @returns {{success: boolean, error?: string}}
   */
  validateAmount(amount, min = 1, max = null) {
    if (!Number.isInteger(amount) || amount < min) {
      return { success: false, error: 'INVALID_AMOUNT' };
    }

    if (max !== null && amount > max) {
      return { success: false, error: 'AMOUNT_TOO_HIGH' };
    }

    return { success: true };
  }

  /**
   * Validate transfer amount
   * @param {any} amount - Amount to validate
   * @returns {{success: boolean, error?: string}}
   */
  validateTransferAmount(amount) {
    if (!Number.isInteger(amount) || amount <= 0) {
      return { success: false, error: 'INVALID_AMOUNT' };
    }

    if (amount < COIN_CONFIG.MIN_TRANSFER_AMOUNT) {
      return { success: false, error: 'MINIMUM_AMOUNT' };
    }

    return { success: true };
  }

  /**
   * Validate user has sufficient balance
   * @param {number} currentBalance - User's current balance
   * @param {number} amount - Amount needed
   * @returns {{success: boolean, error?: string, currentBalance?: number}}
   */
  validateBalance(currentBalance, amount) {
    if (currentBalance < amount) {
      return {
        success: false,
        error: 'INSUFFICIENT_BALANCE',
        currentBalance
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

        // Check belongs to guild
        if (!channel.guild || channel.guild.id !== guildId) {
          invalidIds.push(channelId);
          continue;
        }

        // Check is text channel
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
      return { success: false, error: 'INVALID_CHANNELS', invalidIds };
    }

    return { success: true, channels };
  }

  /**
   * Validate roles exist in guild
   * @param {Object} guild - Discord guild
   * @param {string[]} roleIds - Array of role IDs
   * @returns {{success: boolean, roles?: Array, invalidIds?: Array, error?: string}}
   */
  validateRoles(guild, roleIds) {
    const roles = [];
    const invalidIds = [];

    for (const roleId of roleIds) {
      const role = guild.roles.cache.get(roleId);
      if (!role) {
        invalidIds.push(roleId);
      } else {
        roles.push(role);
      }
    }

    if (invalidIds.length > 0) {
      return { success: false, error: 'INVALID_ROLES', invalidIds };
    }

    return { success: true, roles };
  }
}

export const validationService = new ValidationService();

