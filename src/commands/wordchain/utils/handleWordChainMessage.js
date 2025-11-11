import { getCachedGuild } from '../../../utils/cacheManager.js';
import { createSuccessEmbed, createInfoEmbed } from '../../../utils/createEmbed.js';
import {
  getOrLoadGame,
  getCachedGame,
  addWordToGame,
  removeGameCache,
  setGameCache,
  withProcessingLock
} from './gameStateManager.js';
import { isWordInDictionary, getLastChar, getFirstChar, hasNextWord } from './validateWord.js';
import { endGame } from './updateGameState.js';
import { getRandomWord } from './getRandomWord.js';
import { createAutoGame } from './createNewGame.js';
import { WORDCHAIN_CONFIG } from '../../../config/wordchain.js';
import { EMOJIS } from '../../../config/bot.js';
import { WORDCHAIN_MESSAGES } from '../../../messages/wordchain.js';
import { COIN_CONFIG } from '../../../config/coin.js';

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

  // Lấy config game từ cache hợp nhất
  const guild = await getCachedGuild(message.guild.id);
  const config = guild?.wordChainConfig || null;
  const { playChannelId } = config || {};

  // Bỏ qua nếu không phải kênh game
  if (!playChannelId || playChannelId !== message.channel.id) {
    return;
  }

  // Parse message content
  const content = message.content.trim();
  const words = content.split(/\s+/);

  // Chỉ xử lý tin nhắn có đúng 2 từ
  if (words.length !== 2) return;

  // Sử dụng lock để serialize message processing (tránh race condition)
  await withProcessingLock(message.channel.id, async () => {
    // Lấy game từ cache hoặc load từ DB (trong lock để đảm bảo state mới nhất)
    const game = await getOrLoadGame(message.channel.id);
    if (!game) return;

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

        const errorMsg = await message.reply(WORDCHAIN_MESSAGES.WARNINGS.NOT_YOUR_TURN);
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
          WORDCHAIN_MESSAGES.WARNINGS.WRONG_STARTING_CHAR(lastChar)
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

        const errorMsg = await message.reply(WORDCHAIN_MESSAGES.WARNINGS.WORD_NOT_IN_DICTIONARY);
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

        const errorMsg = await message.reply(WORDCHAIN_MESSAGES.WARNINGS.WORD_ALREADY_USED);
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

        const stats = await endGame(finalGameState, message.author.id, message.author.username);

        // Xóa game khỏi cache
        removeGameCache(message.channel.id);

        // Cập nhật trạng thái game trong Guild (không còn isPlaying field)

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

        // Format top players (tag users với searchCount)
        const topPlayersText = stats.topPlayers
          .map(p => `<@${p.userId}> - ${p.wordsCount}/${p.searchCount || 0}`)
          .join('\n');

        // Tạo embed thống kê game
        const statsEmbed = createInfoEmbed({
          title: WORDCHAIN_MESSAGES.INFO.GAME_ENDED.TITLE,
          description: WORDCHAIN_MESSAGES.INFO.GAME_ENDED.WINNER_DESCRIPTION(stats.winner.userId),
          fields: [
            {
              name: WORDCHAIN_MESSAGES.INFO.GAME_ENDED.TOTAL_WORDS_FIELD,
              value: `${stats.totalWords}`,
              inline: true
            },
            {
              name: WORDCHAIN_MESSAGES.INFO.GAME_ENDED.FINAL_WORD_FIELD,
              value: WORDCHAIN_MESSAGES.INFO.GAME_ENDED.FINAL_WORD_VALUE(stats.finalWord),
              inline: true
            },
            {
              name: '\u200B',
              value: '\u200B',
              inline: false
            },
            {
              name: WORDCHAIN_MESSAGES.INFO.GAME_ENDED.TOTAL_PLAYERS_FIELD,
              value: `${stats.totalPlayers}`,
              inline: true
            },
            {
              name: WORDCHAIN_MESSAGES.INFO.GAME_ENDED.DURATION_FIELD,
              value: formattedDuration,
              inline: true
            },
            {
              name: WORDCHAIN_MESSAGES.INFO.GAME_ENDED.TOP_PLAYERS_FIELD,
              value: topPlayersText || 'Không có'
            },
            // 🆕 COIN REWARDS FIELD
            {
              name: `Phần thưởng`,
              value:
                stats.coinRewards && stats.coinRewards.length > 0
                  ? stats.coinRewards
                      .map(
                        reward =>
                          `<@${reward.userId}> ${reward.total > 0 ? '+' : ''}${reward.total.toLocaleString()} ${COIN_CONFIG.EMOJI_VNMIXX_COIN}`
                      )
                      .join('\n')
                  : 'Không có phần thưởng'
            }
          ]
        });

        // Tạo game mới tự động (game cũ đã bị xóa bởi endGame)
        const newStartWord = getRandomWord();
        const newGame = createAutoGame(message.channel.id, newStartWord);

        const newGameEmbed = createSuccessEmbed({
          title: WORDCHAIN_MESSAGES.SUCCESS.NEW_GAME_AUTO_STARTED.TITLE,
          description: WORDCHAIN_MESSAGES.SUCCESS.NEW_GAME_AUTO_STARTED.DESCRIPTION,
          fields: [
            {
              name: WORDCHAIN_MESSAGES.SUCCESS.NEW_GAME_AUTO_STARTED.START_WORD_FIELD,
              value: `\`\`\`fix\n${newStartWord}\n\`\`\``
            }
          ]
        });

        // Save game mới vào DB
        const savedGame = await newGame.save();

        // Cache game mới
        setGameCache(message.channel.id, savedGame.toObject());

        // Gửi embeds (song song)
        await Promise.all([
          message.channel.send({ embeds: [statsEmbed] }),
          message.channel.send({ embeds: [newGameEmbed] })
        ]);
      }
    } catch (error) {
      console.error('❌ Lỗi khi xử lý word chain message:', error);
      await message.react(RED_TICK).catch(() => {});
    }
  });
}
