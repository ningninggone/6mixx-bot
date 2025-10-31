import { getCachedGuildConfig } from '../../utils/cacheManager.js';
import { getOrLoadGame } from './utils/gameStateManager.js';
import {
  createErrorEmbed,
  createSuccessEmbed,
} from './utils/createGameEmbed.js';
import { vietnameseDictionary } from '../../data/vietnamese-dictionary.js';
import { WordChainGame } from '../../database/models/WordChainGame.js';
import { WORDCHAIN_CONFIG } from '../constants/config.js';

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
            createErrorEmbed('LỖI TÌM KIẾM', 'Vui lòng nhập từ cần tìm kiếm!'),
          ],
        });
      }

      // Lấy config game từ cache
      const config = await getCachedGuildConfig(message.guild.id);
      const { playChannelId } = config || {};

      // Kiểm tra: Phải ở kênh game
      if (!playChannelId || playChannelId !== message.channel.id) {
        const embed = createErrorEmbed(
          'KHÔNG THỂ TÌM KIẾM',
          'Lệnh này chỉ dùng được ở kênh chơi nối từ.'
        );
        return message.reply({ embeds: [embed] });
      }

      // Lấy game từ cache
      const game = await getOrLoadGame(message.channel.id);
      if (!game) {
        return message.reply({
          embeds: [
            createErrorEmbed(
              'KHÔNG CÓ GAME',
              'Không có game nào đang diễn ra ở kênh này.'
            ),
          ],
        });
      }

      // Kiểm tra số lần search của người dùng
      const userId = message.author.id;
      const player = game.players.find((p) => p.userId === userId);

      if (
        player &&
        player.searchCount >= WORDCHAIN_CONFIG.MAX_SEARCH_PER_GAME
      ) {
        const embed = createErrorEmbed(
          'ĐÃ HẾT LƯỢT TÌM KIẾM',
          `Bạn đã sử dụng hết ${WORDCHAIN_CONFIG.MAX_SEARCH_PER_GAME} lượt tìm kiếm trong lần chơi này.`
        );
        return message.reply({ embeds: [embed] });
      }

      // Tìm kiếm trong dictionary
      const searchWord = args[0].toLowerCase().trim();
      const results = vietnameseDictionary[searchWord];

      // Không tìm thấy
      if (!results || results.length === 0) {
        const embed = createErrorEmbed(
          'KHÔNG TÌM THẤY',
          `Không có từ nào bắt đầu bằng "${searchWord}".`
        );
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
          searchCount: 1,
        });
      }

      // Update DB
      if (player) {
        // Player đã tồn tại - increment trong DB
        WordChainGame.updateOne(
          {
            channelId: message.channel.id,
            endedAt: null,
            'players.userId': userId,
          },
          {
            $inc: { 'players.$.searchCount': 1 },
          }
        ).catch((err) => console.error('Lỗi khi update searchCount:', err));
      } else {
        // Player mới - push vào DB
        WordChainGame.updateOne(
          {
            channelId: message.channel.id,
            endedAt: null,
          },
          {
            $push: {
              players: {
                userId: userId,
                username: message.author.username,
                wordsCount: 0,
                searchCount: 1,
              },
            },
          }
        ).catch((err) => console.error('Lỗi khi push player:', err));
      }

      // Tính số lần search còn lại
      const remainingSearches =
        WORDCHAIN_CONFIG.MAX_SEARCH_PER_GAME - currentSearchCount;

      // Tạo embed kết quả
      const displayResults = results.slice(
        0,
        WORDCHAIN_CONFIG.MAX_SEARCH_RESULTS_DISPLAY
      );
      const wordList = displayResults
        .map((word) => `${searchWord} ${word}`)
        .join('\n');

      const embed = createSuccessEmbed(
        `Kết quả tìm kiếm: "${searchWord}"`,
        wordList
      );

      // Thêm các từ còn lại (nếu có)
      if (results.length > WORDCHAIN_CONFIG.MAX_SEARCH_RESULTS_DISPLAY) {
        const remaining = results.slice(
          WORDCHAIN_CONFIG.MAX_SEARCH_RESULTS_DISPLAY
        );
        embed.addFields({
          name: `Và ${remaining.length} từ khác...`,
          value: remaining.join(', '),
        });
      }
      // Thêm lượt tìm kiếm còn lại
      embed.addFields({
        name: 'Lượt tìm kiếm còn lại',
        value: `${remainingSearches}/${WORDCHAIN_CONFIG.MAX_SEARCH_PER_GAME}`,
        inline: true,
      });

      await message.reply({ embeds: [embed] });
    } catch (error) {
      console.error('[WCSEARCH] Command error:', error);
      await message.reply({
        embeds: [
          createErrorEmbed(
            'LỖI HỆ THỐNG',
            'Đã xảy ra lỗi không mong muốn khi xử lý lệnh.\n\nVui lòng thử lại hoặc liên hệ **Quản trị viên** để được hỗ trợ.'
          ),
        ],
      });
    }
  },
};
