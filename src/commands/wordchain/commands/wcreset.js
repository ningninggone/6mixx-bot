// Utilities
import { hasAdministratorPermission } from '../../../utils/checkPermissions.js';
import { getCachedGuild } from '../../../utils/cacheManager.js';
import { createErrorEmbed, createSuccessEmbed } from '../../../utils/createEmbed.js';
import { logger } from '../../../utils/logger.js';

// Feature imports
import { gameService } from '../services/index.js';
import { getRandomWord } from '../utils/helpers.js';
import { WORDCHAIN_MESSAGES } from '../utils/messages.js';

export default {
  name: 'wcreset',
  aliases: ['wcr'],
  description: 'Reset và tạo game nối từ mới',

  async execute(message) {
    try {
      // Validation: Check Administrator permission
      if (!hasAdministratorPermission(message.member)) {
        return message.reply({
          embeds: [
            createErrorEmbed({
              title: WORDCHAIN_MESSAGES.PERMISSIONS.NO_PERMISSION.title,
              description: WORDCHAIN_MESSAGES.PERMISSIONS.NO_PERMISSION.description('Quản trị viên')
            })
          ]
        });
      }

      // Get config
      const guild = await getCachedGuild(message.guild.id);
      const config = guild?.wordChainConfig || null;
      const { playChannelId } = config || {};
      const currentChannelId = message.channel.id;

      // Validation: Must be game channel
      if (!playChannelId || playChannelId !== currentChannelId) {
        return message.reply({
          embeds: [
            createErrorEmbed({
              title: WORDCHAIN_MESSAGES.ERRORS.CANNOT_RESET.title,
              description: WORDCHAIN_MESSAGES.ERRORS.CANNOT_RESET.description
            })
          ]
        });
      }

      // Reset game
      const startWord = getRandomWord();
      const result = await gameService.resetGame(message.guild.id, currentChannelId, startWord);

      if (!result.success) {
        return message.reply({
          embeds: [
            createErrorEmbed({
              title: WORDCHAIN_MESSAGES.ERRORS.SYSTEM_ERROR.title,
              description: WORDCHAIN_MESSAGES.ERRORS.SYSTEM_ERROR.description
            })
          ]
        });
      }

      // Send success message
      await message.channel.send({
        embeds: [
          createSuccessEmbed({
            title: WORDCHAIN_MESSAGES.SUCCESS.GAME_RESET.title,
            description: WORDCHAIN_MESSAGES.SUCCESS.GAME_RESET.description,
            fields: [
              {
                name: WORDCHAIN_MESSAGES.SUCCESS.GAME_RESET.START_WORD_FIELD,
                value: `\`\`\`fix\n${startWord}\n\`\`\``
              }
            ]
          })
        ]
      });

      // Delete command message
      await message.delete().catch(() => {});
    } catch (error) {
      logger.error('[WCRESET] Command error', error, {
        module: 'WcResetCommand',
        function: 'execute',
        user: message.author?.id
      });
      await message.reply({
        embeds: [
          createErrorEmbed({
            title: WORDCHAIN_MESSAGES.ERRORS.SYSTEM_ERROR.title,
            description: WORDCHAIN_MESSAGES.ERRORS.SYSTEM_ERROR.description
          })
        ]
      });
    }
  }
};
