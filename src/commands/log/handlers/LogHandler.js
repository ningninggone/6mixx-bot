import { logService } from '../services/index.js';

/**
 * LogHandler - Wrapper for log event handling
 * Singleton pattern
 *
 * This handler provides a unified interface for log-related events
 * and delegates to the LogService for business logic
 */
class LogHandler {
  /**
   * Send moderation log
   * @param {Object} guild - Discord guild
   * @param {'TIMEOUT'|'UNTIMEOUT'|'KICK'|'BAN'|'UNBAN'} action - Action type
   * @param {Object} payload - Log payload
   * @returns {Promise<void>}
   */
  async sendModerationLog(guild, action, payload) {
    await logService.sendModerationLog(guild, action, payload);
  }

  /**
   * Check if channel should be logged for message events
   * @param {string} guildId - Guild ID
   * @param {string} channelId - Channel ID
   * @returns {Promise<boolean>}
   */
  async shouldLogMessageChannel(guildId, channelId) {
    return await logService.shouldLogMessageChannel(guildId, channelId);
  }
}

export const logHandler = new LogHandler();

