/**
 * BlackjackHandler - Handle Discord button interactions
 * Singleton pattern
 */
import { blackjackService } from '../services/index.js';
import {
  createErrorEmbed,
  createInfoEmbed,
  createSuccessEmbed
} from '../../../../utils/createEmbed.js';
import { BLACKJACK_MESSAGES } from '../utils/messages.js';
import { formatCards, calculateScore } from '../utils/helpers.js';
import { GAME_STATES } from '../utils/constants.js';
import { BLACKJACK_CONFIG } from '../utils/config.js';
import { ActionRowBuilder, ButtonBuilder, ButtonStyle, MessageFlags } from 'discord.js';
import { COIN_CONFIG } from '../../../coin/utils/config.js';

class BlackjackHandler {
  /**
   * Handle button interaction
   * @param {ButtonInteraction} interaction - Discord button interaction
   * @returns {Promise<boolean>} True if handled, false otherwise
   */
  async handleButtonInteraction(interaction) {
    try {
      const customId = interaction.customId;

      // Check if it's a blackjack button
      if (!customId.startsWith('blackjack_')) {
        return false;
      }

      // Parse customId: blackjack_<action>_<userId>
      const parts = customId.split('_');
      if (parts.length !== 3) {
        return false;
      }

      const [, action, userId] = parts;

      // Validate user (only owner can click)
      if (interaction.user.id !== userId) {
        await interaction.reply({
          embeds: [
            createErrorEmbed({
              title: 'Không Thể Xử Lý',
              description: 'Chỉ người chơi của ván game này mới có thể thực hiện hành động này.'
            })
          ],
          flags: MessageFlags.Ephemeral
        });
        return true;
      }

      // Handle different actions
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
      console.error('[BlackjackHandler] Error handling button:', error);
      return false;
    }
  }

  /**
   * Handle Rút bài action
   * @param {ButtonInteraction} interaction - Discord interaction
   * @param {string} userId - User ID
   * @returns {Promise<boolean>}
   * @private
   */
  async #handleHit(interaction, userId) {
    // Show loading feedback immediately
    await interaction.deferUpdate();

    // Show loading message
    const loadingEmbed = createInfoEmbed({
      title: '🎰 Đang Xử Lý...',
      description: '🔄 Đang rút bài cho bạn...',
      fields: [
        {
          name: '⏳ Vui lòng đợi',
          value: 'Đang xử lý hành động của bạn...',
          inline: false
        }
      ]
    });

    await interaction.editReply({
      embeds: [loadingEmbed],
      components: []
    });

    const result = await blackjackService.hit(userId);

    if (!result.success) {
      const error = result.error;
      const errorMsg = BLACKJACK_MESSAGES.ERRORS[error] || BLACKJACK_MESSAGES.ERRORS.SYSTEM_ERROR;

      // Get additional data if available for error messages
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
      return true;
    }

    const gameState = result.data.gameState;

    // Check if game finished (bust)
    if (gameState.state === GAME_STATES.FINISHED) {
      await this.#updateFinishedGame(interaction, result.data);
      return true;
    }

    // Update with new game state
    await this.#updateGameMessage(interaction, gameState);
    return true;
  }

  /**
   * Handle Giữ bài action
   * @param {ButtonInteraction} interaction - Discord interaction
   * @param {string} userId - User ID
   * @returns {Promise<boolean>}
   * @private
   */
  async #handleStand(interaction, userId) {
    // Show loading feedback immediately
    await interaction.deferUpdate();

    // Show loading message
    const loadingEmbed = createInfoEmbed({
      title: '🎰 Đang Xử Lý...',
      description: '🔄 Đang chuyển lượt cho nhà cái...',
      fields: [
        {
          name: '⏳ Vui lòng đợi',
          value: 'Nhà cái đang rút bài...',
          inline: false
        }
      ]
    });

    await interaction.editReply({
      embeds: [loadingEmbed],
      components: []
    });

    const result = await blackjackService.stand(userId);

    if (!result.success) {
      const error = result.error;
      const errorMsg = BLACKJACK_MESSAGES.ERRORS[error] || BLACKJACK_MESSAGES.ERRORS.SYSTEM_ERROR;

      // Get additional data if available for error messages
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
      return true;
    }

    // Game finished - show result
    await this.#updateFinishedGame(interaction, result.data);
    return true;
  }

  /**
   * Handle Nhân đôi cược action
   * @param {ButtonInteraction} interaction - Discord interaction
   * @param {string} userId - User ID
   * @returns {Promise<boolean>}
   * @private
   */
  async #handleDouble(interaction, userId) {
    // Show loading feedback immediately
    await interaction.deferUpdate();

    // Show loading message
    const loadingEmbed = createInfoEmbed({
      title: '🎰 Đang Xử Lý...',
      description: '🔄 Đang nhân đôi cược và rút bài...',
      fields: [
        {
          name: '⏳ Vui lòng đợi',
          value: 'Đang xử lý hành động của bạn...',
          inline: false
        }
      ]
    });

    await interaction.editReply({
      embeds: [loadingEmbed],
      components: []
    });

    const result = await blackjackService.doubleDown(userId);

    if (!result.success) {
      const error = result.error;
      const errorMsg = BLACKJACK_MESSAGES.ERRORS[error] || BLACKJACK_MESSAGES.ERRORS.SYSTEM_ERROR;

      // Get additional data if available for error messages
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
      return true;
    }

    // Game finished - show result
    await this.#updateFinishedGame(interaction, result.data);
    return true;
  }

  /**
   * Update game message with current state
   * @param {ButtonInteraction} interaction - Discord interaction
   * @param {Object} gameState - Game state
   * @private
   */
  async #updateGameMessage(interaction, gameState) {
    const playerCards = gameState.playerCards;
    const dealerCards = gameState.dealerCards;
    const playerScore = gameState.playerScore;
    const dealerVisibleCards = dealerCards.filter(c => !c.hidden);
    const dealerScoreData = calculateScore(dealerVisibleCards);

    const embed = createInfoEmbed({
      title: BLACKJACK_MESSAGES.GAME_STATE.PLAYER_TURN.TITLE,
      description: BLACKJACK_MESSAGES.GAME_STATE.PLAYER_TURN.DESCRIPTION,
      fields: [
        {
          name: '🃏 Bài Của Bạn',
          value: `${formatCards(playerCards)}\n**Điểm: ${playerScore}**`,
          inline: false
        },
        {
          name: '🎰 Bài Nhà Cái',
          value: `${formatCards(dealerCards, true)}\n**Điểm: ${dealerScoreData.score}** (1 lá ẩn)`,
          inline: false
        },
        {
          name: '💰 Tiền Cược',
          value: `${gameState.betAmount.toLocaleString('vi-VN')} ${COIN_CONFIG.EMOJI_MIXX_COIN}`,
          inline: true
        },
        {
          name: '📊 Trạng Thái',
          value: 'Đang chờ bạn chọn hành động',
          inline: true
        }
      ]
    });

    // Create buttons
    const buttons = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId(`blackjack_hit_${gameState.userId}`)
        .setLabel('Rút bài')
        .setStyle(ButtonStyle.Primary),
      new ButtonBuilder()
        .setCustomId(`blackjack_stand_${gameState.userId}`)
        .setLabel('Giữ bài')
        .setStyle(ButtonStyle.Success),
      new ButtonBuilder()
        .setCustomId(`blackjack_double_${gameState.userId}`)
        .setLabel('Nhân đôi cược')
        .setStyle(ButtonStyle.Danger)
    );

    await interaction.editReply({
      embeds: [embed],
      components: [buttons]
    });
  }

  /**
   * Update message with finished game result
   * @param {ButtonInteraction} interaction - Discord interaction
   * @param {Object} resultData - Result data from service
   * @private
   */
  async #updateFinishedGame(interaction, resultData) {
    const { gameState, resultType, coinChange, winnings, newBalance, playerScore, dealerScore } =
      resultData;

    const playerCards = gameState.playerCards;
    const dealerCards = gameState.dealerCards;

    // Get result message
    const resultMsg =
      BLACKJACK_MESSAGES.RESULT[resultType] || BLACKJACK_MESSAGES.RESULT.PLAYER_LOSE;
    const isWin = coinChange > 0;
    const isPush = coinChange === 0;

    const embed = isWin
      ? createSuccessEmbed({
          title: resultMsg.TITLE,
          description:
            typeof resultMsg.DESCRIPTION === 'function'
              ? resultMsg.DESCRIPTION(gameState.betAmount, winnings)
              : resultMsg.DESCRIPTION,
          fields: [
            {
              name: '🃏 Bài Của Bạn',
              value: `${formatCards(playerCards)}\n**Điểm: ${playerScore}**`,
              inline: false
            },
            {
              name: '🎰 Bài Nhà Cái',
              value: `${formatCards(dealerCards)}\n**Điểm: ${dealerScore}**`,
              inline: false
            },
            {
              name: '💰 Tiền Cược',
              value: `${gameState.betAmount.toLocaleString('vi-VN')} ${COIN_CONFIG.EMOJI_MIXX_COIN}`,
              inline: true
            },
            {
              name: isPush ? '💵 Hoàn Lại' : '🎉 Tiền Thắng',
              value: isPush
                ? `${gameState.betAmount.toLocaleString('vi-VN')} ${COIN_CONFIG.EMOJI_MIXX_COIN}`
                : `${winnings.toLocaleString('vi-VN')} ${COIN_CONFIG.EMOJI_MIXX_COIN}`,
              inline: true
            },
            {
              name: '💳 Số Dư Mới',
              value: `${newBalance.toLocaleString('vi-VN')} ${COIN_CONFIG.EMOJI_MIXX_COIN}`,
              inline: true
            }
          ]
        })
      : createErrorEmbed({
          title: resultMsg.TITLE,
          description:
            typeof resultMsg.DESCRIPTION === 'function'
              ? resultMsg.DESCRIPTION(gameState.betAmount)
              : resultMsg.DESCRIPTION,
          fields: [
            {
              name: '🃏 Bài Của Bạn',
              value: `${formatCards(playerCards)}\n**Điểm: ${playerScore}**`,
              inline: false
            },
            {
              name: '🎰 Bài Nhà Cái',
              value: `${formatCards(dealerCards)}\n**Điểm: ${dealerScore}**`,
              inline: false
            },
            {
              name: '💰 Tiền Cược',
              value: `${gameState.betAmount.toLocaleString('vi-VN')} ${COIN_CONFIG.EMOJI_MIXX_COIN}`,
              inline: true
            },
            {
              name: '💳 Số Dư Mới',
              value: `${newBalance.toLocaleString('vi-VN')} ${COIN_CONFIG.EMOJI_MIXX_COIN}`,
              inline: true
            }
          ]
        });

    await interaction.editReply({
      embeds: [embed],
      components: []
    });
  }
}

export const blackjackHandler = new BlackjackHandler();
