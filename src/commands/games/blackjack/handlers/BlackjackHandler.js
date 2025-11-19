/**
 * Handler xử lý các tương tác button Discord cho game Blackjack
 */
import { blackjackService } from '../services/index.js';
import { cacheRepository } from '../repositories/index.js';
import { userRepository } from '../../../coin/repositories/index.js';
import {
  createErrorEmbed,
  createInfoEmbed,
  createSuccessEmbed
} from '../../../../utils/createEmbed.js';
import { BLACKJACK_MESSAGES } from '../utils/messages.js';
import {
  calculateScore,
  formatCoinAmount,
  formatPlayerCards,
  formatDealerCards
} from '../utils/helpers.js';
import { BLACKJACK_CONFIG } from '../utils/config.js';
import { ActionRowBuilder, ButtonBuilder, ButtonStyle, MessageFlags } from 'discord.js';
import { logger } from '../../../../utils/logger.js';
import { COIN_CONFIG } from '../../../coin/utils/config.js';

class BlackjackHandler {
  // Lưu collector reference để có thể stop và reset
  #gameCollectors = new Map(); // userId -> collector

  /**
   * Xử lý tương tác button
   */
  async handleButtonInteraction(interaction) {
    try {
      const customId = interaction.customId;

      // Kiểm tra có phải button blackjack không
      if (!customId.startsWith('blackjack_')) {
        return false;
      }

      // Parse customId: blackjack_<action>_<userId>
      const parts = customId.split('_');
      if (parts.length !== 3) {
        return false;
      }

      const [, action, userId] = parts;

      // Validate user (chỉ owner mới có thể click)
      if (interaction.user.id !== userId) {
        await interaction.reply({
          embeds: [
            createErrorEmbed({
              title: BLACKJACK_MESSAGES.ERRORS.UNAUTHORIZED.TITLE,
              description: BLACKJACK_MESSAGES.ERRORS.UNAUTHORIZED.DESCRIPTION
            })
          ],
          flags: MessageFlags.Ephemeral
        });
        return true;
      }

      // Xử lý các hành động khác nhau
      switch (action) {
        case 'hit':
          return await this.#handleHit(interaction, userId);
        case 'stand':
          return await this.#handleStand(interaction, userId);
        case 'double':
          return await this.#handleDouble(interaction, userId);
        default:
          return false;
      }
    } catch (error) {
      logger.error('[BlackjackHandler] Error handling button', error, {
        module: 'BlackjackHandler',
        function: 'handleButtonInteraction',
        user: interaction.user?.id
      });
      return false;
    }
  }

  /**
   * Xử lý hành động Rút bài
   * @private
   */
  async #handleHit(interaction, userId) {
    // Hiển thị loading feedback ngay lập tức
    await interaction.deferUpdate();

    // Lấy game state hiện tại để hiển thị animation
    const currentGame = cacheRepository.getGame(userId);
    if (!currentGame) {
      await this.#handleError(interaction, { success: false, error: 'GAME_NOT_FOUND' });
      return true;
    }

    // Hiển thị hit animation: "Đang rút bài..."
    const hitAnimationEmbed = createInfoEmbed({
      title: BLACKJACK_MESSAGES.LOADING.TITLE,
      thumbnail: BLACKJACK_CONFIG.THUMBNAILS.DEALING,
      fields: [
        {
          name: BLACKJACK_MESSAGES.GAME_STATE.FIELDS.DEALER_CARDS,
          value: `${formatDealerCards(currentGame.dealerCards, true)}\n**Điểm: ${currentGame.dealerScore}** (1 lá ẩn)`,
          inline: false
        },
        {
          name: BLACKJACK_MESSAGES.GAME_STATE.FIELDS.PLAYER_CARDS,
          value: `${formatPlayerCards(currentGame.playerCards)}\n**Điểm: ${currentGame.playerScore}**\n${BLACKJACK_MESSAGES.LOADING.HIT_DESCRIPTION}`,
          inline: false
        }
      ]
    });

    await interaction.editReply({
      embeds: [hitAnimationEmbed],
      components: []
    });

    // Delay ngắn để hiển thị animation
    await new Promise(resolve => setTimeout(resolve, BLACKJACK_CONFIG.DEALING_DELAY_MS));

    const result = await blackjackService.hit(userId);

    if (!result.success) {
      await this.#handleError(interaction, result);
      return true;
    }

    const gameState = result.data.gameState;

    // Kiểm tra game đã kết thúc chưa (quá 21)
    if (gameState.state === 'FINISHED') {
      await this.#updateFinishedGame(interaction, result.data);
      return true;
    }

    // Cập nhật với trạng thái game mới
    await this.#updateGameMessage(interaction, gameState);
    return true;
  }

  /**
   * Xử lý hành động Giữ bài
   * @private
   */
  async #handleStand(interaction, userId) {
    // Hiển thị loading feedback ngay lập tức
    await interaction.deferUpdate();

    // Hiển thị message loading
    await interaction.editReply({
      embeds: [this.#createLoadingEmbed('stand')],
      components: []
    });

    const result = await blackjackService.stand(userId);

    if (!result.success) {
      await this.#handleError(interaction, result);
      return true;
    }

    // Game đã kết thúc - hiển thị kết quả
    await this.#updateFinishedGame(interaction, result.data);
    return true;
  }

  /**
   * Xử lý hành động Nhân đôi cược
   * @private
   */
  async #handleDouble(interaction, userId) {
    // Hiển thị loading feedback ngay lập tức
    await interaction.deferUpdate();

    // Lấy game state hiện tại để hiển thị animation
    const currentGame = cacheRepository.getGame(userId);
    if (!currentGame) {
      await this.#handleError(interaction, { success: false, error: 'GAME_NOT_FOUND' });
      return true;
    }

    // Hiển thị double animation: "Đang rút bài..." (giống hit)
    const doubleAnimationEmbed = createInfoEmbed({
      title: BLACKJACK_MESSAGES.LOADING.TITLE,
      thumbnail: BLACKJACK_CONFIG.THUMBNAILS.DEALING,
      fields: [
        {
          name: BLACKJACK_MESSAGES.GAME_STATE.FIELDS.DEALER_CARDS,
          value: `${formatDealerCards(currentGame.dealerCards, true)}\n**Điểm: ${currentGame.dealerScore}** (1 lá ẩn)`,
          inline: false
        },
        {
          name: BLACKJACK_MESSAGES.GAME_STATE.FIELDS.PLAYER_CARDS,
          value: `${formatPlayerCards(currentGame.playerCards)}\n**Điểm: ${currentGame.playerScore}**\n${BLACKJACK_MESSAGES.LOADING.DOUBLE_DESCRIPTION}`,
          inline: false
        }
      ]
    });

    await interaction.editReply({
      embeds: [doubleAnimationEmbed],
      components: []
    });

    // Delay ngắn để hiển thị animation
    await new Promise(resolve => setTimeout(resolve, BLACKJACK_CONFIG.DEALING_DELAY_MS));

    const result = await blackjackService.doubleDown(userId);

    if (!result.success) {
      await this.#handleError(interaction, result);
      return true;
    }

    // Game đã kết thúc - hiển thị kết quả
    await this.#updateFinishedGame(interaction, result.data);
    return true;
  }

  /**
   * Xử lý phản hồi lỗi
   * @private
   */
  async #handleError(interaction, result) {
    // Stop collector khi có lỗi nghiêm trọng (game không tồn tại, etc.)
    const userId = interaction.user.id;
    const currentGame = cacheRepository.getGame(userId);
    if (!currentGame || currentGame.state === 'FINISHED') {
      this.#stopCollector(userId);
    }
    const error = result.error;
    const errorMsg = BLACKJACK_MESSAGES.ERRORS[error] || BLACKJACK_MESSAGES.ERRORS.SYSTEM_ERROR;

    // Lấy dữ liệu bổ sung nếu có cho error messages
    const currentBalance = result.currentBalance || 0;
    const betAmount = result.betAmount || 0;
    const minBet = result.minBet || BLACKJACK_CONFIG.MIN_BET;

    await interaction.editReply({
      embeds: [
        createErrorEmbed({
          title: errorMsg.TITLE,
          description:
            typeof errorMsg.DESCRIPTION === 'function'
              ? errorMsg.DESCRIPTION(currentBalance, betAmount || minBet)
              : errorMsg.DESCRIPTION
        })
      ],
      components: []
    });
  }

  /**
   * Tạo embed loading cho hành động
   * @private
   */
  #createLoadingEmbed(action) {
    const descriptions = {
      hit: BLACKJACK_MESSAGES.LOADING.HIT_DESCRIPTION,
      stand: BLACKJACK_MESSAGES.LOADING.STAND_DESCRIPTION,
      double: BLACKJACK_MESSAGES.LOADING.DOUBLE_DESCRIPTION
    };

    const messages = {
      hit: BLACKJACK_MESSAGES.LOADING.HIT_MESSAGE,
      stand: BLACKJACK_MESSAGES.LOADING.STAND_MESSAGE,
      double: BLACKJACK_MESSAGES.LOADING.DOUBLE_MESSAGE
    };

    return createInfoEmbed({
      title: BLACKJACK_MESSAGES.LOADING.TITLE,
      description: descriptions[action] || descriptions.hit,
      fields: [
        {
          name: BLACKJACK_MESSAGES.LOADING.WAIT_FIELD,
          value: messages[action] || messages.hit,
          inline: false
        }
      ]
    });
  }

  /**
   * Cập nhật message với trạng thái game hiện tại
   * @private
   */
  async #updateGameMessage(interaction, gameState) {
    const playerCards = gameState.playerCards;
    const dealerCards = gameState.dealerCards;
    const playerScore = gameState.playerScore;
    const dealerVisibleCards = dealerCards.filter(c => !c.hidden);
    const dealerScoreData = calculateScore(dealerVisibleCards);

    // Layout giống bàn chơi thật: Nhà cái ở trên, người chơi ở dưới
    const embed = createInfoEmbed({
      title: BLACKJACK_MESSAGES.GAME_STATE.PLAYER_TURN.TITLE,
      thumbnail: BLACKJACK_CONFIG.THUMBNAILS.PLAYER_TURN,
      fields: [
        {
          name: BLACKJACK_MESSAGES.GAME_STATE.FIELDS.DEALER_CARDS,
          value: `${formatDealerCards(dealerCards, true)}\n**Điểm: ${dealerScoreData.score}** (1 lá ẩn)`,
          inline: false
        },
        {
          name: BLACKJACK_MESSAGES.GAME_STATE.FIELDS.PLAYER_CARDS,
          value: `${formatPlayerCards(playerCards)}\n**Điểm: ${playerScore}**`,
          inline: false
        },
        {
          name: BLACKJACK_MESSAGES.GAME_STATE.FIELDS.BET_AMOUNT,
          value: `${gameState.betAmount.toLocaleString('vi-VN')} ${COIN_CONFIG.EMOJI_MIXX_COIN}`,
          inline: true
        },
        {
          name: BLACKJACK_MESSAGES.GAME_STATE.FIELDS.STATUS,
          value: BLACKJACK_MESSAGES.GAME_STATE.FIELDS.WAITING_ACTION,
          inline: false
        }
      ]
    });

    // Kiểm tra balance để quyết định có hiển thị nút Double không
    const currentBalance = await userRepository.getUserBalance(gameState.userId);
    const canDouble = currentBalance >= gameState.betAmount;

    // Tạo buttons - chỉ thêm nút Double nếu đủ tiền
    const buttonComponents = [
      new ButtonBuilder()
        .setCustomId(`blackjack_hit_${gameState.userId}`)
        .setLabel('Rút bài')
        .setStyle(ButtonStyle.Primary),
      new ButtonBuilder()
        .setCustomId(`blackjack_stand_${gameState.userId}`)
        .setLabel('Giữ bài')
        .setStyle(ButtonStyle.Success)
    ];

    // Chỉ thêm nút Double nếu đủ tiền
    if (canDouble) {
      buttonComponents.push(
        new ButtonBuilder()
          .setCustomId(`blackjack_double_${gameState.userId}`)
          .setLabel('Nhân đôi cược')
          .setStyle(ButtonStyle.Danger)
      );
    }

    const buttons = new ActionRowBuilder().addComponents(...buttonComponents);

    const message = await interaction.editReply({
      embeds: [embed],
      components: [buttons]
    });

    // Stop collector cũ nếu có
    const oldCollector = this.#gameCollectors.get(gameState.userId);
    if (oldCollector && !oldCollector.ended) {
      oldCollector.stop('reset');
    }

    // Tạo collector mới với timer mới
    this.setupTimeoutCollector(message, gameState.userId);
  }

  /**
   * Setup timeout collector cho game (public method để gọi từ command)
   */
  setupTimeoutCollector(message, userId) {
    const collector = message.createMessageComponentCollector({
      filter: i => i.user.id === userId,
      time: BLACKJACK_CONFIG.ACTION_TIMEOUT
    });

    // Lưu collector reference
    this.#gameCollectors.set(userId, collector);

    collector.on('end', (collected, reason) => {
      // Xóa collector khỏi Map
      this.#gameCollectors.delete(userId);

      if (reason === 'time') {
        // Timeout - end game
        const currentGame = cacheRepository.getGame(userId);
        if (currentGame && currentGame.state !== 'FINISHED') {
          // Auto-stand on timeout
          blackjackService.stand(userId).then(result => {
            if (result.success && result.data) {
              message
                .edit({
                  embeds: [
                    createErrorEmbed({
                      title: BLACKJACK_MESSAGES.ERRORS.GAME_TIMEOUT.TITLE,
                      description: BLACKJACK_MESSAGES.ERRORS.GAME_TIMEOUT.DESCRIPTION
                    })
                  ],
                  components: []
                })
                .catch(() => {});
            }
          });
        }
      }
    });
  }

  /**
   * Stop và cleanup collector cho user
   * @private
   */
  #stopCollector(userId) {
    const collector = this.#gameCollectors.get(userId);
    if (collector && !collector.ended) {
      collector.stop('game_ended');
    }
    this.#gameCollectors.delete(userId);
  }

  /**
   * Tạo embed kết quả game đã kết thúc
   * @private
   */
  #createFinishedGameEmbed(resultData) {
    const { gameState, resultType, coinChange, newBalance, playerScore, dealerScore } = resultData;

    const playerCards = gameState.playerCards;
    const dealerCards = gameState.dealerCards;

    // Get result message
    const resultMsg =
      BLACKJACK_MESSAGES.RESULT[resultType] || BLACKJACK_MESSAGES.RESULT.PLAYER_LOSE;
    const isWin = coinChange > 0;
    const isPush = coinChange === 0;

    // Xác định thumbnail dựa trên kết quả
    let thumbnail;
    if (isWin) {
      thumbnail = BLACKJACK_CONFIG.THUMBNAILS.WIN;
    } else if (isPush) {
      thumbnail = BLACKJACK_CONFIG.THUMBNAILS.PUSH;
    } else {
      thumbnail = BLACKJACK_CONFIG.THUMBNAILS.LOSE;
    }

    // Layout giống bàn chơi thật: Nhà cái ở trên, người chơi ở dưới
    // Đồng bộ với baucua: 5 fields (dealer cards, player cards, details, change, new balance)
    const fields = [
      {
        name: BLACKJACK_MESSAGES.GAME_STATE.FIELDS.DEALER_CARDS,
        value: `${formatDealerCards(dealerCards)}\n**Điểm: ${dealerScore}**`,
        inline: false
      },
      {
        name: BLACKJACK_MESSAGES.GAME_STATE.FIELDS.PLAYER_CARDS,
        value: `${formatPlayerCards(playerCards)}\n**Điểm: ${playerScore}**`,
        inline: false
      },
      {
        name: BLACKJACK_MESSAGES.GAME_STATE.FIELDS.DETAILS,
        value: `${resultMsg.TITLE} • ${playerScore} → ${dealerScore}`,
        inline: false
      },
      {
        name: BLACKJACK_MESSAGES.GAME_STATE.FIELDS.COIN_CHANGE,
        value: formatCoinAmount(coinChange, COIN_CONFIG.EMOJI_MIXX_COIN),
        inline: true
      },
      {
        name: BLACKJACK_MESSAGES.GAME_STATE.FIELDS.NEW_BALANCE,
        value: `${newBalance.toLocaleString('vi-VN')} ${COIN_CONFIG.EMOJI_MIXX_COIN}`,
        inline: true
      }
    ];

    const embedConfig = {
      title: BLACKJACK_MESSAGES.GAME_STATE.FINISHED.TITLE,
      thumbnail,
      fields
    };

    return isWin ? createSuccessEmbed(embedConfig) : createErrorEmbed(embedConfig);
  }

  /**
   * Cập nhật message với kết quả game đã kết thúc
   * @private
   */
  async #updateFinishedGame(interaction, resultData) {
    const embed = this.#createFinishedGameEmbed(resultData);

    // Stop collector khi game kết thúc
    const userId = resultData.gameState?.userId || interaction.user.id;
    this.#stopCollector(userId);

    await interaction.editReply({
      embeds: [embed],
      components: []
    });
  }
}

export const blackjackHandler = new BlackjackHandler();
