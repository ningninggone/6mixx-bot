// External dependencies
import {
  createErrorEmbed,
  createInfoEmbed,
  createSuccessEmbed
} from '../../../../utils/createEmbed.js';
import { ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js';

// Feature imports
import { blackjackService, validationService } from '../services/index.js';
import { BLACKJACK_MESSAGES } from '../utils/messages.js';
import { BLACKJACK_CONFIG } from '../utils/config.js';
import { formatCards } from '../utils/helpers.js';
import { COIN_CONFIG } from '../../../coin/utils/config.js';
import { userRepository } from '../../../coin/repositories/index.js';
import { cacheRepository } from '../repositories/index.js';

export default {
  name: 'blackjack',
  aliases: ['bj', '21'],
  description: 'Bắt đầu ván Blackjack mới',

  async execute(message, args) {
    try {
      // Validate arguments
      if (!args[0]) {
        return message.reply({
          embeds: [
            createErrorEmbed({
              title: BLACKJACK_MESSAGES.ERRORS.MISSING_ARGUMENTS.TITLE,
              description: BLACKJACK_MESSAGES.ERRORS.MISSING_ARGUMENTS.DESCRIPTION
            })
          ]
        });
      }

      // Parse bet amount
      const betAmount = parseInt(args[0], 10);

      // Get user balance
      const userBalance = await userRepository.getUserBalance(message.author.id);

      // Validate bet amount
      const validation = validationService.validateBetAmount(
        betAmount,
        BLACKJACK_CONFIG.MIN_BET,
        userBalance
      );

      if (!validation.success) {
        const error = validation.error;
        const errorMsg = BLACKJACK_MESSAGES.ERRORS[error] || BLACKJACK_MESSAGES.ERRORS.SYSTEM_ERROR;

        return message.reply({
          embeds: [
            createErrorEmbed({
              title: errorMsg.TITLE,
              description:
                typeof errorMsg.DESCRIPTION === 'function'
                  ? errorMsg.DESCRIPTION(
                      validation.minBet || BLACKJACK_CONFIG.MIN_BET,
                      userBalance,
                      betAmount
                    )
                  : errorMsg.DESCRIPTION
            })
          ]
        });
      }

      // Check if already playing
      if (
        cacheRepository.isLocked(message.author.id) ||
        cacheRepository.hasGame(message.author.id)
      ) {
        return message.reply({
          embeds: [
            createErrorEmbed({
              title: BLACKJACK_MESSAGES.ERRORS.ALREADY_PLAYING.TITLE,
              description: BLACKJACK_MESSAGES.ERRORS.ALREADY_PLAYING.DESCRIPTION
            })
          ]
        });
      }

      // Start game
      const result = await blackjackService.startGame(
        message.author.id,
        betAmount,
        null, // messageId will be set after reply
        message.channel.id
      );

      if (!result.success) {
        const error = result.error;
        const errorMsg = BLACKJACK_MESSAGES.ERRORS[error] || BLACKJACK_MESSAGES.ERRORS.SYSTEM_ERROR;

        // Get additional data if available for error messages
        const currentBalance = result.currentBalance || userBalance;
        const errorBetAmount = result.betAmount || betAmount;
        const minBet = result.minBet || validation.minBet || BLACKJACK_CONFIG.MIN_BET;

        return message.reply({
          embeds: [
            createErrorEmbed({
              title: errorMsg.TITLE,
              description:
                typeof errorMsg.DESCRIPTION === 'function'
                  ? errorMsg.DESCRIPTION(currentBalance, errorBetAmount || minBet)
                  : errorMsg.DESCRIPTION
            })
          ]
        });
      }

      const { gameState, newBalance, resultType, coinChange, winnings, playerScore, dealerScore } =
        result.data;

      // Check if game finished immediately (e.g., 2 Aces)
      if (resultType) {
        // Game finished immediately - show result
        const resultMsg =
          BLACKJACK_MESSAGES.RESULT[resultType] || BLACKJACK_MESSAGES.RESULT.PLAYER_LOSE;
        const isWin = coinChange > 0;
        const isPush = coinChange === 0;

        const embed = isWin
          ? createSuccessEmbed({
              title: resultMsg.TITLE,
              description:
                typeof resultMsg.DESCRIPTION === 'function'
                  ? resultMsg.DESCRIPTION(betAmount, winnings)
                  : resultMsg.DESCRIPTION,
              fields: [
                {
                  name: '🃏 Bài Của Bạn',
                  value: `${formatCards(gameState.playerCards)}\n**Điểm: ${playerScore}**`,
                  inline: false
                },
                {
                  name: '🎰 Bài Nhà Cái',
                  value: `${formatCards(gameState.dealerCards)}\n**Điểm: ${dealerScore}**`,
                  inline: false
                },
                {
                  name: '💰 Tiền Cược',
                  value: `${betAmount.toLocaleString('vi-VN')} ${COIN_CONFIG.EMOJI_MIXX_COIN}`,
                  inline: true
                },
                {
                  name: isPush ? '💵 Hoàn Lại' : '🎉 Tiền Thắng',
                  value: isPush
                    ? `${betAmount.toLocaleString('vi-VN')} ${COIN_CONFIG.EMOJI_MIXX_COIN}`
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
                  ? resultMsg.DESCRIPTION(betAmount)
                  : resultMsg.DESCRIPTION,
              fields: [
                {
                  name: '🃏 Bài Của Bạn',
                  value: `${formatCards(gameState.playerCards)}\n**Điểm: ${playerScore}**`,
                  inline: false
                },
                {
                  name: '🎰 Bài Nhà Cái',
                  value: `${formatCards(gameState.dealerCards)}\n**Điểm: ${dealerScore}**`,
                  inline: false
                },
                {
                  name: '💰 Tiền Cược',
                  value: `${betAmount.toLocaleString('vi-VN')} ${COIN_CONFIG.EMOJI_MIXX_COIN}`,
                  inline: true
                },
                {
                  name: '💳 Số Dư Mới',
                  value: `${newBalance.toLocaleString('vi-VN')} ${COIN_CONFIG.EMOJI_MIXX_COIN}`,
                  inline: true
                }
              ]
            });

        return message.reply({ embeds: [embed] });
      }

      // Update messageId in game state
      const sentMessage = await message.reply({
        embeds: [
          createInfoEmbed({
            title: BLACKJACK_MESSAGES.GAME_STATE.PLAYER_TURN.TITLE,
            fields: [
              {
                name: 'Bài Của Bạn',
                value: `${formatCards(gameState.playerCards)}\n**Điểm: ${gameState.playerScore}**`,
                inline: false
              },
              {
                name: 'Bài Nhà Cái',
                value: `${formatCards(gameState.dealerCards, true)}\n**Điểm: ${gameState.dealerScore}** (1 lá ẩn)`,
                inline: false
              },
              {
                name: '💰 Tiền Cược',
                value: `${betAmount.toLocaleString('vi-VN')} ${COIN_CONFIG.EMOJI_MIXX_COIN}`,
                inline: true
              },
              {
                name: '💳 Số Dư',
                value: `${newBalance.toLocaleString('vi-VN')} ${COIN_CONFIG.EMOJI_MIXX_COIN}`,
                inline: true
              }
            ]
          })
        ],
        components: [
          new ActionRowBuilder().addComponents(
            new ButtonBuilder()
              .setCustomId(`blackjack_hit_${message.author.id}`)
              .setLabel('Rút bài')
              .setStyle(ButtonStyle.Primary),
            new ButtonBuilder()
              .setCustomId(`blackjack_stand_${message.author.id}`)
              .setLabel('Giữ bài')
              .setStyle(ButtonStyle.Success),
            new ButtonBuilder()
              .setCustomId(`blackjack_double_${message.author.id}`)
              .setLabel('Nhân đôi cược')
              .setStyle(ButtonStyle.Danger)
          )
        ]
      });

      // Update game state with messageId
      gameState.messageId = sentMessage.id;
      cacheRepository.setGame(message.author.id, gameState);

      // Set up timeout collector
      const collector = sentMessage.createMessageComponentCollector({
        filter: i => i.user.id === message.author.id,
        time: BLACKJACK_CONFIG.ACTION_TIMEOUT
      });

      collector.on('end', (collected, reason) => {
        if (reason === 'time') {
          // Timeout - end game
          const currentGame = cacheRepository.getGame(message.author.id);
          if (currentGame && currentGame.state !== 'FINISHED') {
            // Auto-stand on timeout
            blackjackService.stand(message.author.id).then(result => {
              if (result.success && result.data) {
                sentMessage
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
    } catch (error) {
      console.error('[BLACKJACK] Command error:', error);
      await message.reply({
        embeds: [
          createErrorEmbed({
            title: BLACKJACK_MESSAGES.ERRORS.SYSTEM_ERROR.TITLE,
            description: BLACKJACK_MESSAGES.ERRORS.SYSTEM_ERROR.DESCRIPTION
          })
        ]
      });
    }
  }
};
