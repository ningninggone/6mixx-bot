import { getCachedGuildConfig } from '../../utils/cacheManager.js';
import { getOrLoadGame } from './utils/gameStateManager.js';
import {
  createErrorEmbed,
  createSuccessEmbed,
} from './utils/createGameEmbed.js';
import { vietnameseDictionary } from '../../data/vietnamese-dictionary.js';
import { WordChainGame } from '../../database/models/WordChainGame.js';

export default {
  name: 'wcsearch',
  aliases: ['wcs', 'wcfind', 'wcf'],
  description: 'Tìm các từ bắt đầu bằng chữ cho trước (tối đa 10 lần/game)',

  async execute(message, args) {
    try {
      // Validate input
      if (!args || args.length === 0) {
        return message.reply('Vui lòng nhập từ cần tìm kiếm!');
      }

      // Lấy config game từ cache
      const config = await getCachedGuildConfig(message.guild.id);
      const { playChannelId } = config || {};

      // Kiểm tra: Phải ở kênh game
      if (!playChannelId || playChannelId !== message.channel.id) {
        const embed = createErrorEmbed(
          'Không thể tìm kiếm',
          'Lệnh này chỉ dùng được ở kênh chơi game nối từ.',
          message.author
        );
        return message.channel.send({ embeds: [embed] });
      }

      // Lấy game từ cache
      const game = await getOrLoadGame(message.channel.id);
      if (!game) {
        return message.reply('Không có game nào đang diễn ra!');
      }

      // Kiểm tra số lần search của người dùng
      const userId = message.author.id;
      const player = game.players.find((p) => p.userId === userId);

      if (player && player.searchCount >= 10) {
        const embed = createErrorEmbed(
          'Đã hết lượt tìm kiếm',
          'Bạn đã sử dụng hết 10 lượt tìm kiếm trong game này.',
          message.author
        );
        return message.channel.send({ embeds: [embed] });
      }

      // Tìm kiếm trong dictionary
      const searchWord = args[0].toLowerCase().trim();
      const results = vietnameseDictionary[searchWord];

      // Không tìm thấy
      if (!results || results.length === 0) {
        const embed = createErrorEmbed(
          'Không tìm thấy',
          `Không có từ nào bắt đầu bằng "${searchWord}".`,
          message.author
        );
        return message.channel.send({ embeds: [embed] });
      }

      // Tăng searchCount cho người dùng
      await WordChainGame.updateOne(
        {
          channelId: message.channel.id,
          endedAt: null,
          'players.userId': userId,
        },
        {
          $inc: { 'players.$.searchCount': 1 },
        }
      );

      // Nếu người dùng chưa có trong players, thêm vào
      if (!player) {
        await WordChainGame.updateOne(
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
        );
      }

      // Tính số lần search còn lại
      const currentSearchCount = (player?.searchCount || 0) + 1;
      const remainingSearches = 10 - currentSearchCount;

      // Tạo embed kết quả
      const maxDisplay = 3;
      const displayResults = results.slice(0, maxDisplay);
      const wordList = displayResults
        .map((word) => `${searchWord} ${word}`)
        .join('\n');

      const embed = createSuccessEmbed(
        `Kết quả tìm kiếm: "${searchWord}"`,
        wordList,
        message.author
      );

      // Thêm các từ còn lại (nếu có)
      if (results.length > maxDisplay) {
        const remaining = results.slice(maxDisplay);
        embed.addFields({
          name: `Và ${remaining.length} từ khác...`,
          value: remaining.join(', '),
        });
      }

      // Thêm thông tin số lần search còn lại
      embed.addFields({
        name: 'Lượt tìm kiếm còn lại',
        value: `${remainingSearches}/10`,
        inline: true,
      });

      await message.channel.send({ embeds: [embed] });
    } catch (error) {
      console.error('Lỗi lệnh wcsearch:', error);
      await message.reply('Có lỗi xảy ra khi tìm kiếm!');
    }
  },
};
