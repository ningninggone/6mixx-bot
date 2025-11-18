// Utilities
import { getCachedGuild } from '../../../utils/cacheManager.js';
import { createErrorEmbed, createSuccessEmbed } from '../../../utils/createEmbed.js';
import { logger } from '../../../utils/logger.js';

// Feature imports
import { gameRepository } from '../repositories/index.js';
import { playerService } from '../services/index.js';
import { vietnameseDictionary } from '../../../database/data/vietnamese-dictionary.js';
import { MAX_SEARCH_PER_GAME, MAX_SEARCH_RESULTS_DISPLAY } from '../utils/constants.js';
import { WORDCHAIN_MESSAGES } from '../utils/messages.js';

export default {
  name: 'wcsearch',
  aliases: ['wcs'],
  description: 'Tìm các từ bắt đầu bằng chữ cho trước (tối đa 5 lần/game)',

  async execute(message, args) {
    try {
      // Validate input
      if (!args || args.length === 0) {
        return message.reply({
          embeds: [
            createErrorEmbed({
              title: WORDCHAIN_MESSAGES.ERRORS.SEARCH_MISSING_INPUT.TITLE,
              description: WORDCHAIN_MESSAGES.ERRORS.SEARCH_MISSING_INPUT.DESCRIPTION
            })
          ]
        });
      }

      // Lấy config game từ cache hợp nhất
      const guild = await getCachedGuild(message.guild.id);
      const config = guild?.wordChainConfig || null;
      const { playChannelId } = config || {};

      // Kiểm tra: Phải ở kênh game
      if (!playChannelId || playChannelId !== message.channel.id) {
        const embed = createErrorEmbed({
          title: WORDCHAIN_MESSAGES.ERRORS.CANNOT_SEARCH.TITLE,
          description: WORDCHAIN_MESSAGES.ERRORS.CANNOT_SEARCH.DESCRIPTION
        });
        return message.reply({ embeds: [embed] });
      }

      // Get game
      const game = await gameRepository.getOrLoadGame(message.channel.id);
      if (!game) {
        return message.reply({
          embeds: [
            createErrorEmbed({
              title: WORDCHAIN_MESSAGES.ERRORS.NO_GAME_RUNNING.TITLE,
              description: WORDCHAIN_MESSAGES.ERRORS.NO_GAME_RUNNING.DESCRIPTION
            })
          ]
        });
      }

      // Check player search limit
      const userId = message.author.id;
      const playerStats = playerService.getPlayerStats(game, userId);

      if (playerStats && playerStats.searchCount >= MAX_SEARCH_PER_GAME) {
        return message.reply({
          embeds: [
            createErrorEmbed({
              title: WORDCHAIN_MESSAGES.ERRORS.SEARCH_LIMIT_EXCEEDED.TITLE,
              description:
                WORDCHAIN_MESSAGES.ERRORS.SEARCH_LIMIT_EXCEEDED.DESCRIPTION(MAX_SEARCH_PER_GAME)
            })
          ]
        });
      }

      // Tìm kiếm trong dictionary
      const searchWord = args[0].toLowerCase().trim();
      const results = vietnameseDictionary[searchWord];

      // Không tìm thấy
      if (!results || results.length === 0) {
        const embed = createErrorEmbed({
          title: WORDCHAIN_MESSAGES.ERRORS.SEARCH_NOT_FOUND.TITLE,
          description: WORDCHAIN_MESSAGES.ERRORS.SEARCH_NOT_FOUND.DESCRIPTION(searchWord)
        });
        return message.reply({ embeds: [embed] });
      }

      // Update search count
      const searchInfo = playerService.incrementSearchCount(game, userId, message.author.username);

      // Update DB (async, fire-and-forget)
      const { WordChainGame } = await import('../../../database/models/WordChainGame.js');
      if (searchInfo.isNewPlayer && searchInfo.newPlayer) {
        // New player - push to array
        WordChainGame.updateOne(
          { channelId: message.channel.id, endedAt: null },
          { $push: { players: searchInfo.newPlayer } }
        ).catch(err =>
          logger.error('❌ Lỗi khi update searchCount', err, {
            module: 'WcSearchCommand',
            function: 'execute',
            user: message.author?.id,
            channel: message.channel?.id
          })
        );
      } else {
        // Existing player - increment
        const playerIndex = game.players.findIndex(p => p.userId === userId);
        if (playerIndex !== -1) {
          WordChainGame.updateOne(
            { channelId: message.channel.id, endedAt: null },
            { $inc: { [`players.${playerIndex}.searchCount`]: 1 } }
          ).catch(err =>
            logger.error('❌ Lỗi khi update searchCount', err, {
              module: 'WcSearchCommand',
              function: 'execute',
              user: message.author?.id,
              channel: message.channel?.id
            })
          );
        }
      }

      // Calculate remaining searches
      const remainingSearches = MAX_SEARCH_PER_GAME - searchInfo.currentCount;

      // Create result embed
      const displayResults = results.slice(0, MAX_SEARCH_RESULTS_DISPLAY);
      const wordList = displayResults.map(word => `${searchWord} ${word}`).join('\n');

      const fields = [];

      // Thêm các từ còn lại (nếu có)
      if (results.length > MAX_SEARCH_RESULTS_DISPLAY) {
        const remaining = results.slice(MAX_SEARCH_RESULTS_DISPLAY);
        fields.push({
          name: WORDCHAIN_MESSAGES.SUCCESS.SEARCH_RESULTS.ADDITIONAL_RESULTS(remaining.length),
          value: remaining.join(', ')
        });
      }

      // Thêm lượt tìm kiếm còn lại
      fields.push({
        name: WORDCHAIN_MESSAGES.SUCCESS.SEARCH_RESULTS.REMAINING_SEARCHES,
        value: `${remainingSearches}/${MAX_SEARCH_PER_GAME}`,
        inline: true
      });

      const embed = createSuccessEmbed({
        title: WORDCHAIN_MESSAGES.SUCCESS.SEARCH_RESULTS.TITLE,
        description: `Tìm thấy các từ bắt đầu bằng "${searchWord}":\n${wordList}`,
        fields: fields
      });

      await message.reply({ embeds: [embed] });
    } catch (error) {
      logger.error('[WCSEARCH] Command error', error, {
        module: 'WcSearchCommand',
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
