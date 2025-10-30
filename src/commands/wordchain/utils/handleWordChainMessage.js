import { EmbedBuilder } from 'discord.js';
import { getCachedGuildConfig } from '../../../utils/cacheManager.js';
import {
  getOrLoadGame,
  getCachedGame,
  addWordToGame,
  removeGameCache,
  setGameCache,
} from './gameStateManager.js';
import {
  isWordInDictionary,
  getLastChar,
  getFirstChar,
  hasNextWord,
} from './validateWord.js';
import { endGame } from './updateGameState.js';
import { updateGameStatus } from './updateGameStatus.js';
import { getRandomWord } from './getRandomWord.js';
import { createAutoGame } from './createNewGame.js';
import {
  WORDCHAIN_CONFIG,
  EMOJIS,
  EMBED_COLORS,
} from '../../constants/config.js';

// Custom emoji IDs (từ config)
const BLUE_TICK = EMOJIS.BLUE_TICK;
const RED_TICK = EMOJIS.RED_TICK;

/**
 * Xử lý tin nhắn trong game nối từ
 * @param {Message} message - Discord message object
 */
export async function handleWordChainMessage(message) {
  // Bỏ qua bot messages
  if (message.author.bot) return;

  // Lấy config game từ cache (không query DB)
  const config = await getCachedGuildConfig(message.guild.id);
  const { playChannelId, isPlaying } = config || {};

  // Bỏ qua nếu không phải kênh game hoặc game không đang chơi
  if (!playChannelId || playChannelId !== message.channel.id || !isPlaying) {
    return;
  }

  // Lấy game từ cache (query DB chỉ lần đầu)
  const game = await getOrLoadGame(message.channel.id);
  if (!game) return;

  // Parse message content
  const content = message.content.trim();
  const words = content.split(/\s+/);

  // Chỉ xử lý tin nhắn có đúng 2 từ
  if (words.length !== 2) return;

  // Normalize và cache để tái sử dụng (tối ưu performance)
  const userWord = content.toLowerCase();
  const userWordParts = userWord.split(' ');

  const lastWord = game.currentWord;
  const lastPlayerId = game.lastPlayer?.userId || null;

  // Lấy ký tự đầu/cuối để so sánh (dùng cached parts)
  const lastChar = getLastChar(lastWord);
  const firstChar = getFirstChar(userWord, userWordParts);

  try {
    // Validation 1: Kiểm tra người chơi gửi 2 lần liên tiếp
    if (lastPlayerId && message.author.id === lastPlayerId) {
      await message.react(RED_TICK).catch(() => {});

      const errorMsg = await message.reply('Chưa đến lượt của bạn!');
      setTimeout(
        () => errorMsg.delete().catch(() => {}),
        WORDCHAIN_CONFIG.ERROR_MESSAGE_DELETE_DELAY
      );
      return;
    }

    // Validation 2: Kiểm tra từ đầu khớp với từ cuối của từ trước
    if (firstChar !== lastChar) {
      await message.react(RED_TICK).catch(() => {});

      const errorMsg = await message.reply(
        `Từ bắt đầu phải là \`${lastChar}\``
      );
      setTimeout(
        () => errorMsg.delete().catch(() => {}),
        WORDCHAIN_CONFIG.ERROR_MESSAGE_DELETE_DELAY
      );
      return;
    }

    // Validation 3: Kiểm tra từ có trong từ điển
    if (!isWordInDictionary(userWord, userWordParts)) {
      await message.react(RED_TICK).catch(() => {});

      const errorMsg = await message.reply('Từ này không có trong từ điển!');
      setTimeout(
        () => errorMsg.delete().catch(() => {}),
        WORDCHAIN_CONFIG.ERROR_MESSAGE_DELETE_DELAY
      );
      return;
    }

    // Validation 4: Kiểm tra từ đã được sử dụng (dùng Set cho O(1) lookup)
    const usedWordsSet = new Set(game.usedWords);
    if (usedWordsSet.has(userWord)) {
      await message.react(RED_TICK).catch(() => {});

      const errorMsg = await message.reply('Từ này đã được sử dụng rồi!');
      setTimeout(
        () => errorMsg.delete().catch(() => {}),
        WORDCHAIN_CONFIG.ERROR_MESSAGE_DELETE_DELAY
      );
      return;
    }

    // Từ hợp lệ - React với blue tick
    await message.react(BLUE_TICK).catch(() => {});

    // Cập nhật game state trong cache và DB (async)
    await addWordToGame(message.channel.id, userWord, message.author);

    // Kiểm tra xem còn từ nào có thể nối tiếp không
    const nextChar = getLastChar(userWord, userWordParts);

    // Lấy usedWords mới nhất từ cache (đã update ở trên)
    const updatedGame = getCachedGame(message.channel.id);
    const newUsedWords = updatedGame.usedWords;

    if (!hasNextWord(nextChar, newUsedWords)) {
      // Không còn từ nào - Người này thắng!
      // Lấy game từ cache để tính stats
      const finalGameState = getCachedGame(message.channel.id);

      const stats = await endGame(
        finalGameState,
        message.author.id,
        message.author.username
      );

      // Xóa game khỏi cache
      removeGameCache(message.channel.id);

      // Cập nhật trạng thái game trong Guild
      await updateGameStatus(message.guild.id, false);

      // Tính thời gian chơi
      const duration = Math.floor(stats.duration / 1000); // tổng số giây

      const hours = Math.floor(duration / 3600);
      const minutes = Math.floor((duration % 3600) / 60);
      const seconds = duration % 60;

      // Format thời gian hiển thị
      let formattedDuration;
      if (hours > 0) {
        formattedDuration = `${hours}h ${minutes}m ${seconds}s`;
      } else if (minutes > 0) {
        formattedDuration = `${minutes}m ${seconds}s`;
      } else {
        formattedDuration = `${seconds}s`;
      }

      // Format top players (tag users)
      const topPlayersText = stats.topPlayers
        .map((p, idx) => `${idx + 1}. <@${p.userId}> - ${p.wordsCount} từ`)
        .join('\n');

      // Tạo embed thống kê game
      const statsEmbed = new EmbedBuilder()
        .setColor(EMBED_COLORS.GAME_END)
        .setTitle('GAME KẾT THÚC')
        .setDescription(
          `Chúc mừng <@${stats.winner.userId}> đã chiến thắng!\n\nKhông còn từ nào có thể nối tiếp từ \`${stats.finalWord}\`.`
        )
        .addFields(
          { name: 'Tổng số từ', value: `${stats.totalWords}`, inline: true },
          {
            name: 'Số người chơi',
            value: `${stats.totalPlayers}`,
            inline: true,
          },
          {
            name: 'Thời gian',
            value: formattedDuration,
            inline: true,
          },
          { name: 'Top người chơi', value: topPlayersText || 'Không có' }
        );

      // Tạo game mới tự động (game cũ đã bị xóa bởi endGame)
      const newStartWord = getRandomWord();
      const newGame = createAutoGame(message.channel.id, newStartWord);

      const newGameEmbed = new EmbedBuilder()
        .setColor(EMBED_COLORS.SUCCESS)
        .setTitle('GAME MỚI BẮT ĐẦU')
        .setDescription('Trò chơi nối từ mới đã tự động bắt đầu.')
        .addFields({
          name: 'Từ bắt đầu',
          value: `\`\`\`fix\n${newStartWord}\n\`\`\``,
        });

      // Save game mới vào DB
      const savedGame = await newGame.save();

      // Cache game mới
      setGameCache(message.channel.id, savedGame.toObject());

      // Gửi embeds và update status (song song)
      await Promise.all([
        message.channel.send({ embeds: [statsEmbed] }),
        message.channel.send({ embeds: [newGameEmbed] }),
        updateGameStatus(message.guild.id, true),
      ]);
    }
  } catch (error) {
    console.error('Lỗi khi xử lý word chain message:', error);
    await message.react(RED_TICK).catch(() => {});
  }
}
