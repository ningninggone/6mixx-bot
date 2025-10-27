import { EmbedBuilder } from 'discord.js';
import { getGuildConfig } from './getGuildConfig.js';
import { getCurrentGame } from './getCurrentGame.js';
import {
  isWordInDictionary,
  getLastChar,
  getFirstChar,
  hasNextWord,
} from './validateWord.js';
import { updateGameState, endGame } from './updateGameState.js';
import { updateGameStatus } from './updateGameStatus.js';
import { getRandomWord } from './getRandomWord.js';
import { createAutoGame } from './createNewGame.js';
import { deleteOldGames } from './deleteOldGames.js';

// Custom emoji IDs
const BLUE_TICK = '<:blue_tick:1432226529131233383>';
const RED_TICK = '<:red_tick:1432226447455551571>';

/**
 * Xử lý tin nhắn trong game nối từ
 * @param {Message} message - Discord message object
 */
export async function handleWordChainMessage(message) {
  // Bỏ qua bot messages
  if (message.author.bot) return;

  // Lấy config game từ database
  const config = await getGuildConfig(message.guild.id);
  const { playChannelId, isPlaying } = config || {};

  // Bỏ qua nếu không phải kênh game hoặc game không đang chơi
  if (!playChannelId || playChannelId !== message.channel.id || !isPlaying) {
    return;
  }

  // Lấy game hiện tại từ database
  const game = await getCurrentGame(message.channel.id);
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
      setTimeout(() => errorMsg.delete().catch(() => {}), 2000);
      return;
    }

    // Validation 2: Kiểm tra từ đầu khớp với từ cuối của từ trước
    if (firstChar !== lastChar) {
      await message.react(RED_TICK).catch(() => {});

      const errorMsg = await message.reply(
        `Từ bắt đầu phải là \`${lastChar}\``
      );
      setTimeout(() => errorMsg.delete().catch(() => {}), 2000);
      return;
    }

    // Validation 3: Kiểm tra từ có trong từ điển
    if (!isWordInDictionary(userWord, userWordParts)) {
      await message.react(RED_TICK).catch(() => {});

      const errorMsg = await message.reply('Từ này không có trong từ điển!');
      setTimeout(() => errorMsg.delete().catch(() => {}), 2000);
      return;
    }

    // Validation 4: Kiểm tra từ đã được sử dụng (dùng Set cho O(1) lookup)
    const usedWordsSet = new Set(game.usedWords);
    if (usedWordsSet.has(userWord)) {
      await message.react(RED_TICK).catch(() => {});

      const errorMsg = await message.reply('Từ này đã được sử dụng rồi!');
      setTimeout(() => errorMsg.delete().catch(() => {}), 2000);
      return;
    }

    // Từ hợp lệ - React với blue tick
    await message.react(BLUE_TICK).catch(() => {});

    // Cập nhật game state trong database
    await updateGameState(message.channel.id, userWord, message.author);

    // Kiểm tra xem còn từ nào có thể nối tiếp không
    const nextChar = getLastChar(userWord, userWordParts);

    // Tạo usedWords mới để kiểm tra (tránh query DB lần nữa)
    const newUsedWords = [...game.usedWords, userWord];

    if (!hasNextWord(nextChar, newUsedWords)) {
      // Không còn từ nào - Người này thắng!
      const stats = await endGame(
        message.channel.id,
        message.author.id,
        message.author.username
      );

      // Cập nhật trạng thái game trong Guild
      await updateGameStatus(message.guild.id, false);

      // Tính thời gian chơi
      const duration = Math.floor(stats.duration / 1000); // seconds
      const minutes = Math.floor(duration / 60);
      const seconds = duration % 60;

      // Format top players
      const topPlayersText = stats.topPlayers
        .map((p, idx) => `${idx + 1}. ${p.username} - ${p.wordsCount} từ`)
        .join('\n');

      // Tạo embed thống kê game
      const statsEmbed = new EmbedBuilder()
        .setColor('#FFD700')
        .setTitle('GAME KẾT THÚC')
        .setDescription(
          `Chúc mừng <@${stats.winner.userId}> đã chiến thắng!\n\nKhông còn từ nào có thể nối tiếp từ "${stats.finalWord}".`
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
            value: `${minutes}m ${seconds}s`,
            inline: true,
          },
          { name: 'Top người chơi', value: topPlayersText || 'Không có' }
        )
        .setFooter({
          text: `Từ bắt đầu: ${stats.startWord} | Từ kết thúc: ${stats.finalWord}`,
        })
        .setTimestamp();

      // Xóa game cũ trước khi tạo game mới (đảm bảo chỉ có 1 bản ghi)
      await deleteOldGames([message.channel.id]);

      // Tạo game mới tự động
      const newStartWord = getRandomWord();
      const newGame = createAutoGame(message.channel.id, newStartWord);

      const newGameEmbed = new EmbedBuilder()
        .setColor('#00FF99')
        .setTitle('GAME MỚI BẮT ĐẦU')
        .setDescription('Trò chơi nối từ mới đã tự động bắt đầu.')
        .addFields({
          name: 'Từ bắt đầu',
          value: `\`\`\`fix\n${newStartWord}\n\`\`\``,
        })
        .setTimestamp();

      // Gửi cả 2 embeds và lưu game mới (song song)
      await Promise.all([
        message.channel.send({ embeds: [statsEmbed] }),
        message.channel.send({ embeds: [newGameEmbed] }),
        newGame.save(),
        updateGameStatus(message.guild.id, true),
      ]);
    }
  } catch (error) {
    console.error('Lỗi khi xử lý word chain message:', error);
    await message.react(RED_TICK).catch(() => {});
  }
}
