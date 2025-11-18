/**
 * PinHandler - Handle Discord message events for pin feature
 * Singleton pattern
 */

import { pinService } from '../services/index.js';
import { TIMING } from '../utils/constants.js';
import { logger } from '../../../utils/logger.js';

class PinHandler {
  // Debounce timers per channel
  #channelTimers = new Map();

  /**
   * Handle message creation - schedule pin refresh
   * @param {Message} message - Discord message
   * @returns {Promise<void>}
   */
  async handleMessageCreate(message) {
    try {
      // Pre-checks
      if (!message?.channel?.id || !message?.guild) return;

      // Schedule refresh with debounce
      await this.#scheduleRefresh(message.channel);
    } catch (error) {
      logger.error('[PinHandler] Error handling message create', error, {
        module: 'PinHandler',
        function: 'handleMessageCreate',
        channel: message.channel?.id
      });
    }
  }

  /**
   * Schedule pin refresh with debounce
   * @param {Channel} channel - Discord channel
   * @private
   */
  async #scheduleRefresh(channel) {
    try {
      const channelId = channel.id;

      // Clear existing timer
      if (this.#channelTimers.has(channelId)) {
        clearTimeout(this.#channelTimers.get(channelId));
      }

      // Set new timer
      const timeoutId = setTimeout(async () => {
        this.#channelTimers.delete(channelId);
        await this.#refreshPin(channel);
      }, TIMING.REFRESH_DELAY);

      this.#channelTimers.set(channelId, timeoutId);
    } catch (error) {
      logger.error('[PinHandler] Error scheduling refresh', error, {
        module: 'PinHandler',
        function: 'scheduleRefresh',
        channelId: channel?.id
      });
    }
  }

  /**
   * Refresh pin message for channel
   * @param {Channel} channel - Discord channel
   * @private
   */
  async #refreshPin(channel) {
    try {
      const guildId = channel.guild.id;
      const channelId = channel.id;

      // Get pin entry
      const result = await pinService.getPinEntry(guildId, channelId);
      if (!result.success || !result.entry) return;

      const entry = result.entry;

      // Check if active
      if (entry.isActive === false) return;

      // Delete old pin message
      if (entry.lastMessageId) {
        await channel.messages.delete(entry.lastMessageId).catch(() => {});
      }

      // Send new pin message
      const sent = await channel
        .send(`Tin nhắn được ghim:\n${entry.content}`)
        .catch(() => null);

      // Update last message ID
      if (sent?.id) {
        await pinService.updateLastMessageId(guildId, channelId, sent.id);
      }
    } catch (error) {
      logger.error('[PinHandler] Error refreshing pin', error, {
        module: 'PinHandler',
        function: 'refreshPin',
        channelId: channel?.id
      });
    }
  }

  /**
   * Manually trigger pin refresh (for pinstart command)
   * @param {Channel} channel - Discord channel
   * @returns {Promise<void>}
   */
  async triggerRefresh(channel) {
    await this.#scheduleRefresh(channel);
  }
}

export const pinHandler = new PinHandler();

