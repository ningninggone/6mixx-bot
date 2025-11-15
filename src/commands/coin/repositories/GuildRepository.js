// import { Guild } from '../../../database/models/Guild.js';
// import { invalidateGuildCache } from '../../../utils/cacheManager.js';
import { getCachedGuild } from '../../../utils/cacheManager.js';

/**
 * GuildRepository - Data access layer for Guild coinConfig
 * Singleton pattern
 *
 * Responsibilities:
 * - All database operations for coinConfig
 */
class GuildRepository {
  /**
   * Get coin config for guild
   * @param {string} guildId - Discord guild ID
   * @returns {Promise<Object>}
   */
  async getCoinConfig(guildId) {
    try {
      const guildData = await getCachedGuild(guildId);
      return (
        guildData?.coinConfig || {
          lastAwardAt: null
        }
      );
    } catch (error) {
      console.error(`[GuildRepository] Error getting coinConfig for ${guildId}:`, error);
      return {
        lastAwardAt: null
      };
    }
  }
}

export const guildRepository = new GuildRepository();
