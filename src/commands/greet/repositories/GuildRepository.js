import { Guild } from '../../../database/models/Guild.js';
import { cacheRepository } from './CacheRepository.js';

/**
 * GuildRepository - Data access layer for Guild greetConfig
 * Singleton pattern
 *
 * Responsibilities:
 * - All database operations for greetConfig
 * - CRUD operations
 * - Cache management
 */
class GuildRepository {
  /**
   * Get greetConfig for a guild
   * @param {string} guildId - Discord guild ID
   * @returns {Promise<Object|null>}
   */
  async getGreetConfig(guildId) {
    try {
      // Check cache first
      const cacheKey = `guild:${guildId}:greet`;
      const cached = cacheRepository.get(cacheKey);
      if (cached) return cached;

      // Load from DB
      const guild = await Guild.findOne({ guildId }, 'greetConfig').lean();
      const config = guild?.greetConfig || null;

      // Cache result
      if (config) {
        cacheRepository.set(cacheKey, config);
      }

      return config;
    } catch (error) {
      console.error(`[GuildRepository] Error getting greetConfig for ${guildId}:`, error);
      return null;
    }
  }

  /**
   * Setup hello greeting configuration
   * @param {string} guildId - Discord guild ID
   * @param {string} channelId - Greeting channel ID
   * @param {string|null} message - Greeting message template
   * @returns {Promise<{success: boolean, error?: string}>}
   */
  async setupHelloGreeting(guildId, channelId, message = null) {
    try {
      await Guild.findOneAndUpdate(
        { guildId },
        {
          $set: {
            'greetConfig.helloChannelId': channelId,
            'greetConfig.helloMessage': message
          }
        },
        { upsert: true, new: true }
      );

      // Invalidate cache
      this.invalidateCache(guildId);

      return { success: true };
    } catch (error) {
      console.error('[GuildRepository] Error setting up hello greeting:', error);
      return { success: false, error: 'SETUP_FAILED' };
    }
  }

  /**
   * Setup goodbye greeting configuration
   * @param {string} guildId - Discord guild ID
   * @param {string} channelId - Greeting channel ID
   * @param {string|null} message - Greeting message template
   * @returns {Promise<{success: boolean, error?: string}>}
   */
  async setupGoodbyeGreeting(guildId, channelId, message = null) {
    try {
      await Guild.findOneAndUpdate(
        { guildId },
        {
          $set: {
            'greetConfig.goodbyeChannelId': channelId,
            'greetConfig.goodbyeMessage': message
          }
        },
        { upsert: true, new: true }
      );

      // Invalidate cache
      this.invalidateCache(guildId);

      return { success: true };
    } catch (error) {
      console.error('[GuildRepository] Error setting up goodbye greeting:', error);
      return { success: false, error: 'SETUP_FAILED' };
    }
  }

  /**
   * Get hello channel ID
   * @param {string} guildId - Discord guild ID
   * @returns {Promise<string|null>}
   */
  async getHelloChannelId(guildId) {
    try {
      const config = await this.getGreetConfig(guildId);
      return config?.helloChannelId || null;
    } catch (error) {
      console.error('[GuildRepository] Error getting hello channel ID:', error);
      return null;
    }
  }

  /**
   * Get hello message template
   * @param {string} guildId - Discord guild ID
   * @returns {Promise<string|null>}
   */
  async getHelloMessage(guildId) {
    try {
      const config = await this.getGreetConfig(guildId);
      return config?.helloMessage || null;
    } catch (error) {
      console.error('[GuildRepository] Error getting hello message:', error);
      return null;
    }
  }

  /**
   * Get goodbye channel ID
   * @param {string} guildId - Discord guild ID
   * @returns {Promise<string|null>}
   */
  async getGoodbyeChannelId(guildId) {
    try {
      const config = await this.getGreetConfig(guildId);
      return config?.goodbyeChannelId || null;
    } catch (error) {
      console.error('[GuildRepository] Error getting goodbye channel ID:', error);
      return null;
    }
  }

  /**
   * Get goodbye message template
   * @param {string} guildId - Discord guild ID
   * @returns {Promise<string|null>}
   */
  async getGoodbyeMessage(guildId) {
    try {
      const config = await this.getGreetConfig(guildId);
      return config?.goodbyeMessage || null;
    } catch (error) {
      console.error('[GuildRepository] Error getting goodbye message:', error);
      return null;
    }
  }

  /**
   * Invalidate cache for guild
   * @param {string} guildId - Discord guild ID
   */
  invalidateCache(guildId) {
    const cacheKey = `guild:${guildId}:greet`;
    cacheRepository.delete(cacheKey);
  }
}

export const guildRepository = new GuildRepository();

