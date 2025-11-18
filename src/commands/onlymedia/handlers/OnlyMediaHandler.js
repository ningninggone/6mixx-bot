import { onlyMediaService } from '../services/index.js';
import { hasMediaAttachments } from '../utils/helpers.js';
import { ONLYMEDIA_MESSAGES } from '../utils/messages.js';
import { TIMING } from '../utils/constants.js';
import { createWarningEmbed } from '../../../utils/createEmbed.js';
import { logger } from '../../../utils/logger.js';

/**
 * OnlyMediaHandler - Handle message interception for onlyMedia channels
 * Singleton pattern
 */
class OnlyMediaHandler {
  /**
   * Handle message in channel - check if it's onlyMedia channel and validate attachments
   * @param {Message} message - Discord message
   * @returns {Promise<void>}
   */
  async handleMessage(message) {
    try {
      // Pre-checks
      if (!message.guild) return;
      if (message.author.bot) return;

      // Check if channel is onlyMedia channel
      const isOnlyMedia = await onlyMediaService.isOnlyMediaChannel(
        message.guild.id,
        message.channel.id
      );

      if (!isOnlyMedia) return;

      // Check if message has media attachments
      const hasMedia = hasMediaAttachments(message);

      if (!hasMedia) {
        // Delete the message
        await message.delete().catch(() => {});

        // Send warning (auto-delete after 5 seconds)
        const warningEmbed = createWarningEmbed(ONLYMEDIA_MESSAGES.WARNINGS.MISSING_MEDIA);

        const warningMessage = await message.channel
          .send({
            content: `${message.author}`,
            embeds: [warningEmbed]
          })
          .catch(() => {});

        // Delete warning after delay
        if (warningMessage) {
          setTimeout(() => {
            warningMessage.delete().catch(() => {});
          }, TIMING.DELETE_WARNING_DELAY);
        }
      }
    } catch (error) {
      logger.error('[OnlyMediaHandler] Error handling message', error, {
        module: 'OnlyMediaHandler',
        function: 'handleMessage',
        user: message.author?.id,
        channel: message.channel?.id
      });
    }
  }
}

export const onlyMediaHandler = new OnlyMediaHandler();

