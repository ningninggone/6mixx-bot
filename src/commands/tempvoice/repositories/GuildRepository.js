/**
 * GuildRepository - Guild Config Data Access Layer
 * Handles guild configuration for temp voice system
 * Singleton pattern for efficiency
 */

import { Guild } from '../../../database/models/Guild.js';
import { getCachedGuild, invalidateGuildCache } from '../../../utils/cacheManager.js';

class GuildRepository {
  /**
   * Get temp voice config for guild (with cache)
   * @param {string} guildId - Guild ID
   * @returns {Promise<{ success: boolean, data?: Object, error?: string }>}
   */
  async getTempVoiceConfig(guildId) {
    try {
      const guild = await getCachedGuild(guildId);
      const config = guild?.tempVoiceConfig || { lobbyChannelId: null, categoryId: null };

      return {
        success: true,
        data: config
      };
    } catch (error) {
      console.error('❌ [GuildRepository] Error getting temp voice config:', error);
      return {
        success: false,
        error: 'Failed to get config'
      };
    }
  }

  /**
   * Set temp voice config for guild
   * @param {string} guildId - Guild ID
   * @param {string} lobbyChannelId - Lobby channel ID
   * @param {string} categoryId - Category ID
   * @returns {Promise<{ success: boolean, error?: string }>}
   */
  async setTempVoiceConfig(guildId, lobbyChannelId, categoryId) {
    try {
      await Guild.findOneAndUpdate(
        { guildId },
        { $set: { tempVoiceConfig: { lobbyChannelId, categoryId } } },
        { upsert: true }
      );

      // Invalidate cache to force reload
      invalidateGuildCache(guildId);

      return { success: true };
    } catch (error) {
      console.error('❌ [GuildRepository] Error setting temp voice config:', error);
      return {
        success: false,
        error: 'Failed to set config'
      };
    }
  }
}

// Singleton instance
const guildRepository = new GuildRepository();
export default guildRepository;
