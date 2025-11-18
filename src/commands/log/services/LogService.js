import { guildRepository } from '../repositories/index.js';
import { createInfoEmbed } from '../../../utils/createEmbed.js';
import { logger } from '../../../utils/logger.js';

/**
 * LogService - Core business logic for Log feature
 * Singleton pattern
 *
 * Responsibilities:
 * - Business logic orchestration
 * - Coordinate between repositories
 * - Return Result objects
 */
class LogService {
  /**
   * Setup message log
   * @param {string} guildId - Guild ID
   * @param {string} channelId - Log channel ID
   * @param {string[]} sourceChannelIds - Source channel IDs to monitor
   * @returns {Promise<{success: boolean, error?: string}>}
   */
  async setupMessageLog(guildId, channelId, sourceChannelIds = []) {
    try {
      const result = await guildRepository.setupMessageLog(guildId, channelId, sourceChannelIds);
      return result;
    } catch (error) {
      logger.error('[LogService] Error setting up message log', error, {
        module: 'LogService',
        function: 'setupMessageLog',
        guildId,
        channelId
      });
      return { success: false, error: 'SYSTEM_ERROR' };
    }
  }

  /**
   * Setup moderation log
   * @param {string} guildId - Guild ID
   * @param {string} channelId - Log channel ID
   * @returns {Promise<{success: boolean, error?: string}>}
   */
  async setupModerationLog(guildId, channelId) {
    try {
      const result = await guildRepository.setupModerationLog(guildId, channelId);
      return result;
    } catch (error) {
      logger.error('[LogService] Error setting up moderation log', error, {
        module: 'LogService',
        function: 'setupModerationLog',
        guildId,
        channelId
      });
      return { success: false, error: 'SYSTEM_ERROR' };
    }
  }

  /**
   * Get log configuration
   * @param {string} guildId - Guild ID
   * @returns {Promise<{success: boolean, data?: Object, error?: string}>}
   */
  async getLogConfig(guildId) {
    try {
      const config = await guildRepository.getLogConfig(guildId);

      if (!config) {
        return {
          success: true,
          data: {
            message: null,
            moderation: null
          }
        };
      }

      return {
        success: true,
        data: config
      };
    } catch (error) {
      logger.error('[LogService] Error getting log config', error, {
        module: 'LogService',
        function: 'getLogConfig',
        guildId
      });
      return { success: false, error: 'SYSTEM_ERROR' };
    }
  }

  /**
   * Send moderation log
   * @param {Object} guild - Discord guild
   * @param {'TIMEOUT'|'UNTIMEOUT'|'KICK'|'BAN'|'UNBAN'} action - Action type
   * @param {Object} payload - Log payload
   * @returns {Promise<void>}
   */
  async sendModerationLog(guild, action, payload) {
    try {
      const channelId = await guildRepository.getModerationLogChannelId(guild.id);
      if (!channelId) return;

      const logChannel = guild.channels.cache.get(channelId);
      if (!logChannel) return;

      const { targetMention, moderatorMention, reason, duration } = payload || {};

      const titleMap = {
        TIMEOUT: 'ĐÃ TIMEOUT',
        UNTIMEOUT: 'ĐÃ GỠ TIMEOUT',
        KICK: 'ĐÃ KICK',
        BAN: 'ĐÃ BAN',
        UNBAN: 'ĐÃ UNBAN'
      };

      const fields = [
        {
          name: 'Thành viên',
          value: targetMention || 'N/A',
          inline: false
        },
        {
          name: 'Người thực hiện',
          value: moderatorMention || 'Không xác định',
          inline: false
        }
      ];

      if (duration && action === 'TIMEOUT') {
        fields.push({ name: 'Thời gian', value: duration, inline: true });
      }
      if (reason && reason.trim().length > 0) {
        fields.push({ name: 'Lý do', value: reason, inline: false });
      }

      const embed = createInfoEmbed({
        title: `${titleMap[action] || 'HÀNH ĐỘNG MODERATION'}`,
        fields,
        hasTimestamp: true
      });

      await logChannel.send({ embeds: [embed] }).catch(() => {});
    } catch (error) {
      logger.error('[LogService] Error sending moderation log', error, {
        module: 'LogService',
        function: 'sendModerationLog',
        guildId: guild?.id,
        action
      });
    }
  }

  /**
   * Check if channel should be logged for message events
   * @param {string} guildId - Guild ID
   * @param {string} channelId - Channel ID to check
   * @returns {Promise<boolean>}
   */
  async shouldLogMessageChannel(guildId, channelId) {
    try {
      const sourceChannelIds = await guildRepository.getMessageLogSourceChannelIds(guildId);

      // If no source channels specified, log all channels
      if (sourceChannelIds.length === 0) return true;

      // Otherwise, only log if in source list
      return sourceChannelIds.includes(channelId);
    } catch (error) {
      logger.error('[LogService] Error checking message channel', error, {
        module: 'LogService',
        function: 'shouldLogMessageChannel',
        guildId,
        channelId
      });
      return false;
    }
  }
}

export const logService = new LogService();

