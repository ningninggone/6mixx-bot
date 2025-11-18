// Utilities
import { hasAdministratorPermission } from '../../../utils/checkPermissions.js';
import { getCachedGuild, invalidateGuildCache } from '../../../utils/cacheManager.js';
import {
  createErrorEmbed,
  createSuccessEmbed,
  createWarningEmbed
} from '../../../utils/createEmbed.js';
import { logger } from '../../../utils/logger.js';

// Feature imports
import { gameService } from '../services/index.js';
import { getRandomWord } from '../utils/helpers.js';
import { WORDCHAIN_MESSAGES } from '../utils/messages.js';

export default {
  name: 'wcstart',
  aliases: ['wcst'],
  description: 'Bắt đầu trò chơi nối từ',

  async execute(message) {
    try {
      // Validation: Check Administrator permission
      if (!hasAdministratorPermission(message.member)) {
        return message.reply({
          embeds: [
            createErrorEmbed({
              title: WORDCHAIN_MESSAGES.PERMISSIONS.NO_PERMISSION.TITLE,
              description: WORDCHAIN_MESSAGES.PERMISSIONS.NO_PERMISSION.DESCRIPTION('Quản trị viên')
            })
          ]
        });
      }

      // Get current config
      const guild = await getCachedGuild(message.guild.id);
      const config = guild?.wordChainConfig || null;
      const { playChannelId } = config || {};
      const currentChannelId = message.channel.id;

      // Check: Game already exists in current channel
      if (playChannelId === currentChannelId) {
        return message.reply({
          embeds: [
            createErrorEmbed({
              title: WORDCHAIN_MESSAGES.ERRORS.GAME_ALREADY_RUNNING.TITLE,
              description: WORDCHAIN_MESSAGES.ERRORS.GAME_ALREADY_RUNNING.DESCRIPTION
            })
          ]
        });
      }

      // Delete old games
      const channelsToClean = playChannelId
        ? [currentChannelId, playChannelId]
        : [currentChannelId];
      await gameService.deleteOldGames(channelsToClean);

      // Start new game
      const startWord = getRandomWord();
      const result = await gameService.startGame(message.guild.id, currentChannelId, startWord);

      if (!result.success) {
        return message.reply({
          embeds: [
            createErrorEmbed({
              title: WORDCHAIN_MESSAGES.ERRORS.SYSTEM_ERROR.TITLE,
              description: WORDCHAIN_MESSAGES.ERRORS.SYSTEM_ERROR.DESCRIPTION
            })
          ]
        });
      }

      // Update guild config
      await gameService.updateGameConfig(message.guild.id, currentChannelId);

      // Invalidate guild cache
      invalidateGuildCache(message.guild.id);

      // Prepare tasks
      const tasks = [
        message.channel.send({
          embeds: [
            createSuccessEmbed({
              title: WORDCHAIN_MESSAGES.SUCCESS.GAME_STARTED.TITLE,
              description: WORDCHAIN_MESSAGES.SUCCESS.GAME_STARTED.DESCRIPTION,
              fields: [
                {
                  name: WORDCHAIN_MESSAGES.SUCCESS.GAME_STARTED.START_WORD_FIELD,
                  value: `\`\`\`fix\n${startWord}\n\`\`\``
                }
              ]
            })
          ]
        })
      ];

      // Notify old channel if game was moved
      if (playChannelId && playChannelId !== currentChannelId) {
        const oldChannel = message.guild.channels.cache.get(playChannelId);
        if (oldChannel) {
          tasks.push(
            oldChannel.send({
              embeds: [
                createWarningEmbed({
                  title: WORDCHAIN_MESSAGES.GAME_TRANSFER.CANCELLED.TITLE,
                  description:
                    WORDCHAIN_MESSAGES.GAME_TRANSFER.CANCELLED.DESCRIPTION(currentChannelId)
                })
              ]
            })
          );
        }
      }

      await Promise.all(tasks);
      await message.delete().catch(() => {});
    } catch (error) {
      logger.error('[WCSTART] Command error', error, {
        module: 'WcStartCommand',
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
