import { getCachedGuild } from '../../../utils/cacheManager.js';
import { createSuccessEmbed, createInfoEmbed } from '../../../utils/createEmbed.js';
import { logger } from '../../../utils/logger.js';
import { gameRepository, cacheRepository } from '../repositories/index.js';
import { gameService, validationService, playerService, rewardService } from '../services/index.js';
import { getRandomWord } from '../utils/helpers.js';
import { EMOJIS } from '../../../config/bot.js';
import { WORDCHAIN_MESSAGES } from '../utils/messages.js';
import { ERROR_MESSAGE_DELETE_DELAY, REQUIRED_WORD_COUNT } from '../utils/constants.js';

/**
 * MessageHandler - Xử lý tin nhắn trong game nối từ
 * Singleton pattern
 *
 * Responsibilities:
 * - Parse và validate messages
 * - Orchestrate game flow với services
 * - Handle UI responses (embeds, reactions)
 * - Auto-restart games khi kết thúc
 */
class MessageHandler {
  #BLUE_TICK = EMOJIS.BLUE_TICK;
  #RED_TICK = EMOJIS.RED_TICK;

  /**
   * Handle message trong word chain channel
   * @param {Message} message - Discord message object
   * @returns {Promise<void>}
   */
  async handleMessage(message) {
    // Pre-check: Bỏ qua bot messages
    if (message.author.bot) return;

    // Pre-check: Kiểm tra channel có phải game channel không
    const config = await this._getGameConfig(message.guild.id);
    if (!config || config.playChannelId !== message.channel.id) {
      return;
    }

    // Parse message
    const parseResult = this._parseMessage(message);
    if (!parseResult) return; // Invalid format

    const { userWord, userWordParts } = parseResult;

    // Process với lock để tránh race condition
    await cacheRepository.withLock(message.channel.id, async () => {
      await this._processWord(message, userWord, userWordParts);
    });
  }

  /**
   * Get game config từ cache
   * @private
   */
  async _getGameConfig(guildId) {
    const guild = await getCachedGuild(guildId);
    return guild?.wordChainConfig || null;
  }

  /**
   * Parse message content
   * @private
   * @returns {{userWord: string, userWordParts: Array<string>}|null}
   */
  _parseMessage(message) {
    const content = message.content.trim();
    const words = content.split(/\s+/);

    // Chỉ xử lý tin nhắn có đúng 2 từ
    if (words.length !== REQUIRED_WORD_COUNT) return null;

    // Normalize (lowercase once)
    const userWord = content.toLowerCase();
    const userWordParts = words.map(w => w.toLowerCase());

    return { userWord, userWordParts };
  }

  /**
   * Process word (core logic)
   * @private
   */
  async _processWord(message, userWord, userWordParts) {
    try {
      // Get game từ cache/DB
      const game = await gameRepository.getOrLoadGame(message.channel.id);
      if (!game) return;

      // Validate word
      const validationResult = validationService.validateAll(
        game,
        message.author.id,
        userWord,
        userWordParts
      );

      if (!validationResult.success) {
        await this._showValidationError(message, validationResult.error, validationResult.data);
        return;
      }

      // Word is valid - react with blue tick
      await message.react(this.#BLUE_TICK).catch(() => {});

      // Update game state
      const playerInfo = playerService.addWord(game, message.author.id, message.author.username);

      // Update lastPlayer và currentWord
      game.currentWord = userWord;
      game.lastPlayer = {
        userId: message.author.id,
        username: message.author.username
      };
      game.usedWords.push(userWord);
      game.usedWordsSet.add(userWord);

      // Queue batch update to DB
      gameRepository.queueWordUpdate(
        message.channel.id,
        userWord,
        game.lastPlayer,
        playerInfo.playerIndex,
        playerInfo.newPlayer
      );

      // Check if game is over
      const isOver = validationService.isGameOver(userWord, userWordParts, game.usedWordsSet);

      if (isOver) {
        await this._handleGameEnd(message, game);
      }
    } catch (error) {
      logger.error('❌ Lỗi khi xử lý word chain message', error, {
        module: 'MessageHandler',
        function: '_processWord',
        user: message.author?.id,
        channel: message.channel?.id
      });
      await message.react(this.#RED_TICK).catch(() => {});
    }
  }

  /**
   * Show validation error
   * @private
   */
  async _showValidationError(message, errorCode, errorData) {
    await message.react(this.#RED_TICK).catch(() => {});

    let errorMessage;
    switch (errorCode) {
      case 'SAME_PLAYER':
        errorMessage = WORDCHAIN_MESSAGES.WARNINGS.NOT_YOUR_TURN;
        break;
      case 'WRONG_CHAR':
        errorMessage = WORDCHAIN_MESSAGES.WARNINGS.WRONG_STARTING_CHAR(errorData.lastChar);
        break;
      case 'NOT_IN_DICTIONARY':
        errorMessage = WORDCHAIN_MESSAGES.WARNINGS.WORD_NOT_IN_DICTIONARY;
        break;
      case 'ALREADY_USED':
        errorMessage = WORDCHAIN_MESSAGES.WARNINGS.WORD_ALREADY_USED;
        break;
      default:
        errorMessage = 'Lỗi không xác định';
    }

    const errorMsg = await message.reply(errorMessage);
    setTimeout(() => errorMsg.delete().catch(() => {}), ERROR_MESSAGE_DELETE_DELAY);
  }

  /**
   * Handle game end (winner found)
   * @private
   */
  async _handleGameEnd(message, game) {
    // End game và get stats
    const endResult = await gameService.endGame(game, message.author.id, message.author.username);

    if (!endResult.success) {
      logger.error('❌ Failed to end game', null, {
        module: 'MessageHandler',
        function: '_handleGameEnd',
        channel: message.channel?.id,
        error: endResult.error
      });
      return;
    }

    const stats = endResult.data;

    // Create stats embed
    const statsEmbed = this._createStatsEmbed(stats);

    // Auto-restart game
    const newStartWord = getRandomWord();
    const restartResult = await gameService.autoRestartGame(
      message.guild.id,
      message.channel.id,
      newStartWord
    );

    if (restartResult.success) {
      const newGameEmbed = this._createNewGameEmbed(newStartWord);

      // Send both embeds
      await Promise.all([
        message.channel.send({ embeds: [statsEmbed] }),
        message.channel.send({ embeds: [newGameEmbed] })
      ]);
    } else {
      // Chỉ send stats nếu ko restart được
      await message.channel.send({ embeds: [statsEmbed] });
    }
  }

  /**
   * Create stats embed
   * @private
   */
  _createStatsEmbed(stats) {
    // Format duration
    const duration = Math.floor(stats.duration / 1000);
    const hours = Math.floor(duration / 3600);
    const minutes = Math.floor((duration % 3600) / 60);
    const seconds = duration % 60;

    let formattedDuration;
    if (hours > 0) {
      formattedDuration = `${hours}h ${minutes}m ${seconds}s`;
    } else if (minutes > 0) {
      formattedDuration = `${minutes}m ${seconds}s`;
    } else {
      formattedDuration = `${seconds}s`;
    }

    // Format top players
    const topPlayersText = stats.topPlayers
      .map(p => `<@${p.userId}> - ${p.wordsCount}/${p.searchCount || 0}`)
      .join('\n');

    // Format rewards
    const rewardsText = rewardService.formatRewardsForDisplay(stats.coinRewards);

    return createInfoEmbed({
      title: WORDCHAIN_MESSAGES.INFO.GAME_ENDED.title,
      description: WORDCHAIN_MESSAGES.INFO.GAME_ENDED.WINNER_DESCRIPTION(
        stats.winner.userId,
        stats.finalWord
      ),
      fields: [
        {
          name: WORDCHAIN_MESSAGES.INFO.GAME_ENDED.TOTAL_WORDS_FIELD,
          value: `${stats.totalWords}`,
          inline: true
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
        {
          name: 'Phần thưởng',
          value: rewardsText
        }
      ]
    });
  }

  /**
   * Create new game embed
   * @private
   */
  _createNewGameEmbed(startWord) {
    return createSuccessEmbed({
      title: WORDCHAIN_MESSAGES.SUCCESS.NEW_GAME_AUTO_STARTED.title,
      description: WORDCHAIN_MESSAGES.SUCCESS.NEW_GAME_AUTO_STARTED.description,
      fields: [
        {
          name: WORDCHAIN_MESSAGES.SUCCESS.NEW_GAME_AUTO_STARTED.START_WORD_FIELD,
          value: `\`\`\`fix\n${startWord}\n\`\`\``
        }
      ]
    });
  }
}

// Export singleton instance
export const messageHandler = new MessageHandler();
