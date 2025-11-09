import { getCachedGuild } from '../../utils/cacheManager.js';
import { createErrorEmbed, createSuccessEmbed } from '../../utils/createEmbed.js';
import { getOrLoadGame } from './utils/gameStateManager.js';
import { vietnameseDictionary } from '../../database/data/vietnamese-dictionary.js';
import { WordChainGame } from '../../database/models/WordChainGame.js';
import { User } from '../../database/models/User.js';
import { WORDCHAIN_CONFIG } from '../../config/wordchain.js';
import { WORDCHAIN_MESSAGES } from '../../messages/wordchain.js';
import { COIN_CONFIG } from '../../config/coin.js';

export default {
  name: 'wcsearch',
  aliases: ['wcs', 'wcfind', 'wcf'],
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

      // Lấy game từ cache
      const game = await getOrLoadGame(message.channel.id);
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

      // Kiểm tra số lần search của người dùng
      const userId = message.author.id;
      const player = game.players.find(p => p.userId === userId);

      if (player && player.searchCount >= WORDCHAIN_CONFIG.MAX_SEARCH_PER_GAME) {
        const embed = createErrorEmbed({
          title: WORDCHAIN_MESSAGES.ERRORS.SEARCH_LIMIT_EXCEEDED.TITLE,
          description: WORDCHAIN_MESSAGES.ERRORS.SEARCH_LIMIT_EXCEEDED.DESCRIPTION(
            WORDCHAIN_CONFIG.MAX_SEARCH_PER_GAME
          )
        });
        return message.reply({ embeds: [embed] });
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

      // Tính số lần search hiện tại
      const currentSearchCount = (player?.searchCount || 0) + 1;

      // Update cache
      if (player) {
        // Player đã tồn tại - increment searchCount trong cache
        player.searchCount = currentSearchCount;
      } else {
        // Player mới - thêm vào cache
        game.players.push({
          userId: userId,
          username: message.author.username,
          wordsCount: 0,
          searchCount: 1
        });
      }

      // Update DB
      if (player) {
        // Player đã tồn tại - increment trong DB
        WordChainGame.updateOne(
          {
            channelId: message.channel.id,
            endedAt: null,
            'players.userId': userId
          },
          {
            $inc: { 'players.$.searchCount': 1 }
          }
        ).catch(err => console.error('Lỗi khi update searchCount:', err));
      } else {
        // Player mới - push vào DB
        WordChainGame.updateOne(
          {
            channelId: message.channel.id,
            endedAt: null
          },
          {
            $push: {
              players: {
                userId: userId,
                username: message.author.username,
                wordsCount: 0,
                searchCount: 1
              }
            }
          }
        ).catch(err => console.error('Lỗi khi push player:', err));
      }

      // 🆕 TRỪ COIN CHO VIỆC SEARCH (cho phép âm balance) và log transaction
      try {
        const penalty = COIN_CONFIG.WORDCHAIN_SEARCH_PENALTY;

        // Update coin balance
        await User.findOneAndUpdate(
          { userId },
          { $inc: { coins: -penalty } },
          { upsert: true }
        );

        // Log transaction
        const { logTransaction } = await import('../../commands/coin/utils/coinService.js');
        await logTransaction({
          guildId: message.guild.id,
          fromUserId: userId,
          amount: penalty,
          type: 'wordchain',
          description: `WordChain search penalty`,
          channelId: message.channel.id,
          messageId: message.id
        });

        console.log(`🔍 ${message.author.username} search: -${penalty} ${COIN_CONFIG.EMOJI_VNMIXX_COIN}`);
      } catch (error) {
        console.error('❌ Lỗi trừ coin khi search:', error);
      }

      // Tính số lần search còn lại
      const remainingSearches = WORDCHAIN_CONFIG.MAX_SEARCH_PER_GAME - currentSearchCount;

      // Tạo embed kết quả
      const displayResults = results.slice(0, WORDCHAIN_CONFIG.MAX_SEARCH_RESULTS_DISPLAY);
      const wordList = displayResults.map(word => `${searchWord} ${word}`).join('\n');

      const fields = [];

      // Thêm các từ còn lại (nếu có)
      if (results.length > WORDCHAIN_CONFIG.MAX_SEARCH_RESULTS_DISPLAY) {
        const remaining = results.slice(WORDCHAIN_CONFIG.MAX_SEARCH_RESULTS_DISPLAY);
        fields.push({
          name: WORDCHAIN_MESSAGES.SUCCESS.SEARCH_RESULTS.ADDITIONAL_RESULTS(remaining.length),
          value: remaining.join(', ')
        });
      }

      // Thêm lượt tìm kiếm còn lại
      fields.push({
        name: WORDCHAIN_MESSAGES.SUCCESS.SEARCH_RESULTS.REMAINING_SEARCHES,
        value: `${remainingSearches}/${WORDCHAIN_CONFIG.MAX_SEARCH_PER_GAME}`,
        inline: true
      });

      const embed = createSuccessEmbed({
        title: WORDCHAIN_MESSAGES.SUCCESS.SEARCH_RESULTS.TITLE,
        description: `Tìm thấy các từ bắt đầu bằng "${searchWord}":\n${wordList}`,
        fields: fields
      });

      await message.reply({ embeds: [embed] });
    } catch (error) {
      console.error('[WCSEARCH] Command error:', error);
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
