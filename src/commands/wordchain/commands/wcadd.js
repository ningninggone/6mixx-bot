// Utilities
import { createErrorEmbed, createSuccessEmbed } from '../../../utils/createEmbed.js';
import { logger } from '../../../utils/logger.js';

// Feature imports
import { WORDCHAIN_MESSAGES } from '../utils/messages.js';
import { WORD_SUGGESTION_CHANNEL_ID } from '../utils/constants.js';

export default {
  name: 'wcadd',
  aliases: ['wca'],
  description: 'Gửi từ muốn thêm vào từ điển nối từ',

  async execute(message, args, client) {
    try {
      // Validation: Check if word is provided
      if (!args[0]) {
        return message.reply({
          embeds: [
            createErrorEmbed({
              title: WORDCHAIN_MESSAGES.ERRORS.WORD_MISSING.TITLE,
              description: WORDCHAIN_MESSAGES.ERRORS.WORD_MISSING.DESCRIPTION
            })
          ]
        });
      }

      // Parse input: Join all args into one word/phrase
      const wordToAdd = args.join(' ').trim();

      // Get suggestion channel
      const suggestionChannel = client.channels.cache.get(WORD_SUGGESTION_CHANNEL_ID);

      if (!suggestionChannel) {
        logger.error(`[WCADD] Suggestion channel not found: ${WORD_SUGGESTION_CHANNEL_ID}`, null, {
          module: 'WcAddCommand',
          function: 'execute',
          user: message.author?.id,
          channelId: WORD_SUGGESTION_CHANNEL_ID
        });
        return message.reply({
          embeds: [
            createErrorEmbed({
              title: WORDCHAIN_MESSAGES.ERRORS.SYSTEM_ERROR.TITLE,
              description: WORDCHAIN_MESSAGES.ERRORS.SYSTEM_ERROR.DESCRIPTION
            })
          ]
        });
      }

      // Create suggestion embed
      const suggestionEmbed = {
        color: 0x00ff99,
        title: 'YÊU CẦU THÊM TỪ VÀO TỪ ĐIỂN',
        description: `Từ được đề xuất: **"${wordToAdd}"**`,
        fields: [
          {
            name: 'Người đề xuất',
            value: `<@${message.author.id}>`,
            inline: true
          }
        ]
      };

      // Send to suggestion channel
      await suggestionChannel.send({ embeds: [suggestionEmbed] });

      // Send success confirmation to user
      await message.reply({
        embeds: [
          createSuccessEmbed({
            title: WORDCHAIN_MESSAGES.SUCCESS.WORD_ADDED.TITLE,
            description: WORDCHAIN_MESSAGES.SUCCESS.WORD_ADDED.DESCRIPTION(wordToAdd)
          })
        ]
      });
    } catch (error) {
      logger.error('[WCADD] Command error', error, {
        module: 'WcAddCommand',
        function: 'execute',
        user: message.author?.id
      });
      await message.reply({
        embeds: [
          createErrorEmbed({
            title: WORDCHAIN_MESSAGES.ERRORS.SYSTEM_ERROR.TITLE,
            description: WORDCHAIN_MESSAGES.ERRORS.SYSTEM_ERROR.DESCRIPTION
          })
        ]
      });
    }
  }
};
