import { guildRepository } from '../repositories/index.js';
import { formatGreetingMessage } from '../utils/helpers.js';
import { logger } from '../../../utils/logger.js';

/**
 * GreetService - Core business logic for Greet feature
 * Singleton pattern
 *
 * Responsibilities:
 * - Business logic orchestration
 * - Coordinate between repositories
 * - Return Result objects
 */
class GreetService {
  /**
   * Setup hello greeting
   * @param {string} guildId - Guild ID
   * @param {string} channelId - Greeting channel ID
   * @param {string|null} message - Greeting message template
   * @returns {Promise<{success: boolean, error?: string}>}
   */
  async setupHelloGreeting(guildId, channelId, message = null) {
    try {
      const result = await guildRepository.setupHelloGreeting(guildId, channelId, message);
      return result;
    } catch (error) {
      logger.error('[GreetService] Error setting up hello greeting', error, {
        module: 'GreetService',
        function: 'setupHelloGreeting',
        channelId
      });
      return { success: false, error: 'SYSTEM_ERROR' };
    }
  }

  /**
   * Setup goodbye greeting
   * @param {string} guildId - Guild ID
   * @param {string} channelId - Greeting channel ID
   * @param {string|null} message - Greeting message template
   * @returns {Promise<{success: boolean, error?: string}>}
   */
  async setupGoodbyeGreeting(guildId, channelId, message = null) {
    try {
      const result = await guildRepository.setupGoodbyeGreeting(guildId, channelId, message);
      return result;
    } catch (error) {
      logger.error('[GreetService] Error setting up goodbye greeting', error, {
        module: 'GreetService',
        function: 'setupGoodbyeGreeting',
        channelId
      });
      return { success: false, error: 'SYSTEM_ERROR' };
    }
  }

  /**
   * Get greet configuration
   * @param {string} guildId - Guild ID
   * @returns {Promise<{success: boolean, data?: Object, error?: string}>}
   */
  async getGreetConfig(guildId) {
    try {
      const config = await guildRepository.getGreetConfig(guildId);

      if (!config) {
        return {
          success: true,
          data: {
            hello: null,
            goodbye: null
          }
        };
      }

      return {
        success: true,
        data: {
          hello: {
            channelId: config.helloChannelId || null,
            message: config.helloMessage || null
          },
          goodbye: {
            channelId: config.goodbyeChannelId || null,
            message: config.goodbyeMessage || null
          }
        }
      };
    } catch (error) {
      logger.error('[GreetService] Error getting greet config', error, {
        module: 'GreetService',
        function: 'getGreetConfig'
      });
      return { success: false, error: 'SYSTEM_ERROR' };
    }
  }

  /**
   * Send hello greeting to member
   * @param {Object} member - Discord guild member
   * @returns {Promise<void>}
   */
  async sendHelloGreeting(member) {
    try {
      const channelId = await guildRepository.getHelloChannelId(member.guild.id);
      if (!channelId) return;

      const channel = member.guild.channels.cache.get(channelId);
      if (!channel) return;

      const template = await guildRepository.getHelloMessage(member.guild.id);
      const message = formatGreetingMessage(template, member);

      await channel.send(message).catch(() => {});
    } catch (error) {
      const channelId = await guildRepository.getHelloChannelId(member.guild.id).catch(() => null);
      logger.error('[GreetService] Error sending hello greeting', error, {
        module: 'GreetService',
        function: 'sendHelloGreeting',
        user: member.user?.id,
        channelId
      });
    }
  }

  /**
   * Send goodbye greeting for member
   * @param {Object} member - Discord guild member
   * @returns {Promise<void>}
   */
  async sendGoodbyeGreeting(member) {
    try {
      const channelId = await guildRepository.getGoodbyeChannelId(member.guild.id);
      if (!channelId) return;

      const channel = member.guild.channels.cache.get(channelId);
      if (!channel) return;

      const template = await guildRepository.getGoodbyeMessage(member.guild.id);
      const message = formatGreetingMessage(template, member);

      await channel.send(message).catch(() => {});
    } catch (error) {
      const channelId = await guildRepository.getGoodbyeChannelId(member.guild.id).catch(() => null);
      logger.error('[GreetService] Error sending goodbye greeting', error, {
        module: 'GreetService',
        function: 'sendGoodbyeGreeting',
        user: member.user?.id,
        channelId
      });
    }
  }
}

export const greetService = new GreetService();

