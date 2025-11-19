// External dependencies
import {
  createErrorEmbed,
  createInfoEmbed,
  createSuccessEmbed,
  createWarningEmbed
} from '../../../../utils/createEmbed.js';
import { ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js';

// Feature imports
import { blackjackService, validationService } from '../services/index.js';
import { BLACKJACK_MESSAGES } from '../utils/messages.js';
import { BLACKJACK_CONFIG } from '../utils/config.js';
import { formatCoinAmount, formatPlayerCards, formatDealerCards } from '../utils/helpers.js';
import { COIN_CONFIG } from '../../../coin/utils/config.js';
import { userRepository } from '../../../coin/repositories/index.js';
import { logger } from '../../../../utils/logger.js';
import { cacheRepository } from '../repositories/index.js';

export default {
  name: 'blackjack',
  aliases: ['bj', '21', 'xidach', 'xd'],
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

      // Tạo embed xác nhận
      const confirmEmbed = createWarningEmbed({
        title: BLACKJACK_MESSAGES.CONFIRMATION.TITLE,
        thumbnail: BLACKJACK_CONFIG.THUMBNAILS.CONFIRMATION,
        fields: [
          {
            name: BLACKJACK_MESSAGES.CONFIRMATION.FIELDS.BALANCE,
            value: `${userBalance.toLocaleString('vi-VN')} ${COIN_CONFIG.EMOJI_MIXX_COIN}`,
            inline: false
          },
          {
            name: BLACKJACK_MESSAGES.CONFIRMATION.FIELDS.BET_AMOUNT,
            value: `${betAmount.toLocaleString('vi-VN')} ${COIN_CONFIG.EMOJI_MIXX_COIN}`,
            inline: false
          },
          {
            name: BLACKJACK_MESSAGES.CONFIRMATION.FIELDS.BALANCE_AFTER_BET,
            value: `${(userBalance - betAmount).toLocaleString('vi-VN')} ${COIN_CONFIG.EMOJI_MIXX_COIN}`,
            inline: false
          }
        ]
      });

      // Tạo buttons xác nhận/hủy
      const confirmButtons = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId(`blackjack_confirm_${message.author.id}`)
          .setLabel('Xác nhận')
          .setStyle(ButtonStyle.Success),
        new ButtonBuilder()
          .setCustomId(`blackjack_cancel_${message.author.id}`)
          .setLabel('Hủy')
          .setStyle(ButtonStyle.Danger)
      );

      // Gửi message xác nhận
      const confirmMessage = await message.reply({
        embeds: [confirmEmbed],
        components: [confirmButtons]
      });

      // Tạo collector để lắng nghe button interactions
      const collector = confirmMessage.createMessageComponentCollector({
        filter: i => i.user.id === message.author.id,
        time: BLACKJACK_CONFIG.CONFIRMATION_TIMEOUT,
        max: 1
      });

      // Xử lý khi user click button
      collector.on('collect', async interaction => {
        // User click Hủy
        if (interaction.customId === `blackjack_cancel_${message.author.id}`) {
          return interaction.update({
            embeds: [
              createWarningEmbed({
                title: BLACKJACK_MESSAGES.SUCCESS.CANCELLED.TITLE,
                description: BLACKJACK_MESSAGES.SUCCESS.CANCELLED.DESCRIPTION
              })
            ],
            components: []
          });
        }

        // User click Xác nhận - bắt đầu game
        if (interaction.customId === `blackjack_confirm_${message.author.id}`) {
          await interaction.deferUpdate();

          // Hiển thị loading embed với dealing animation
          const loadingEmbed = createInfoEmbed({
            title: BLACKJACK_MESSAGES.DEALING.TITLE,
            thumbnail: BLACKJACK_CONFIG.THUMBNAILS.DEALING,
            fields: [
              {
                name: BLACKJACK_MESSAGES.DEALING.FIELDS.STATUS,
                value: BLACKJACK_MESSAGES.DEALING.PLACEHOLDER,
                inline: false
              }
            ]
          });

          await interaction.editReply({ embeds: [loadingEmbed], components: [] });

          // Start game
          const result = await blackjackService.startGame(
            message.author.id,
            betAmount,
            null, // messageId will be set after reply
            message.channel.id
          );

          if (!result.success) {
            const error = result.error;
            const errorMsg =
              BLACKJACK_MESSAGES.ERRORS[error] || BLACKJACK_MESSAGES.ERRORS.SYSTEM_ERROR;

            // Get additional data if available for error messages
            const currentBalance = result.currentBalance || userBalance;
            const errorBetAmount = result.betAmount || betAmount;
            const minBet = result.minBet || validation.minBet || BLACKJACK_CONFIG.MIN_BET;

            return interaction.editReply({
              embeds: [
                createErrorEmbed({
                  title: errorMsg.TITLE,
                  description:
                    typeof errorMsg.DESCRIPTION === 'function'
                      ? errorMsg.DESCRIPTION(currentBalance, errorBetAmount || minBet)
                      : errorMsg.DESCRIPTION
                })
              ],
              components: []
            });
          }

          const { gameState, newBalance, resultType, coinChange, playerScore, dealerScore } =
            result.data;

          // Check if game finished immediately (e.g., 2 Aces)
          if (resultType) {
            // Game finished immediately - show result with dealing animation first
            // Dealing animation: hiển thị từng lá bài với delay

            // Animation chia bài cho người chơi
            for (let i = 0; i < gameState.playerCards.length; i++) {
              await new Promise(resolve => setTimeout(resolve, BLACKJACK_CONFIG.DEALING_DELAY_MS));

              const partialPlayerCards = gameState.playerCards.slice(0, i + 1);
              const dealingEmbed = createInfoEmbed({
                title: BLACKJACK_MESSAGES.DEALING.TITLE,
                thumbnail: BLACKJACK_CONFIG.THUMBNAILS.DEALING,
                fields: [
                  {
                    name: BLACKJACK_MESSAGES.DEALING.FIELDS.DEALER_CARDS,
                    value: BLACKJACK_MESSAGES.DEALING.PLACEHOLDER,
                    inline: false
                  },
                  {
                    name: BLACKJACK_MESSAGES.DEALING.FIELDS.PLAYER_CARDS,
                    value: `${formatPlayerCards(partialPlayerCards)}\n${BLACKJACK_MESSAGES.DEALING.DEALING_CARD}`,
                    inline: false
                  }
                ]
              });

              await interaction.editReply({ embeds: [dealingEmbed] });
            }

            // Animation chia bài cho nhà cái
            for (let i = 0; i < gameState.dealerCards.length; i++) {
              await new Promise(resolve => setTimeout(resolve, BLACKJACK_CONFIG.DEALING_DELAY_MS));

              // Khi đang chia bài, luôn ẩn lá bài thứ 2 của nhà cái
              // Chỉ hiển thị lá đầu tiên + 🂠 **Ẩn** khi có từ 2 lá trở lên
              let dealerCardsDisplay;
              if (i === 0) {
                // Lá đầu tiên: hiển thị bình thường
                dealerCardsDisplay = formatDealerCards([gameState.dealerCards[0]]);
              } else {
                // Từ lá thứ 2 trở đi: chỉ hiển thị lá đầu tiên + 🂠 **Ẩn**
                const firstCard = gameState.dealerCards[0];
                dealerCardsDisplay = `${firstCard.emoji} **${firstCard.name}**  🂠 **Ẩn**`;
              }

              const dealingEmbed = createInfoEmbed({
                title: BLACKJACK_MESSAGES.DEALING.TITLE,
                thumbnail: BLACKJACK_CONFIG.THUMBNAILS.DEALING,
                fields: [
                  {
                    name: BLACKJACK_MESSAGES.DEALING.FIELDS.DEALER_CARDS,
                    value: `${dealerCardsDisplay}\n${BLACKJACK_MESSAGES.DEALING.DEALING_CARD}`,
                    inline: false
                  },
                  {
                    name: BLACKJACK_MESSAGES.DEALING.FIELDS.PLAYER_CARDS,
                    value: `${formatPlayerCards(gameState.playerCards)}\n**Điểm: ${playerScore}**`,
                    inline: false
                  }
                ]
              });

              await interaction.editReply({ embeds: [dealingEmbed] });
            }

            // Hiển thị kết quả cuối cùng với layout mới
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
                value: `${formatDealerCards(gameState.dealerCards)}\n**Điểm: ${dealerScore}**`,
                inline: false
              },
              {
                name: BLACKJACK_MESSAGES.GAME_STATE.FIELDS.PLAYER_CARDS,
                value: `${formatPlayerCards(gameState.playerCards)}\n**Điểm: ${playerScore}**`,
                inline: false
              },
              {
                name: 'Chi tiết',
                value: resultMsg.TITLE,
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
              title: resultMsg.TITLE,
              thumbnail,
              fields
            };

            const embed = isWin ? createSuccessEmbed(embedConfig) : createErrorEmbed(embedConfig);

            return interaction.editReply({ embeds: [embed], components: [] });
          }

          // Game chưa kết thúc - hiển thị dealing animation rồi mới hiển thị game state
          // Dealing animation: hiển thị từng lá bài với delay
          // Animation chia bài cho người chơi
          for (let i = 0; i < gameState.playerCards.length; i++) {
            await new Promise(resolve => setTimeout(resolve, BLACKJACK_CONFIG.DEALING_DELAY_MS));

            const partialPlayerCards = gameState.playerCards.slice(0, i + 1);
            const dealingEmbed = createInfoEmbed({
              title: BLACKJACK_MESSAGES.DEALING.TITLE,
              thumbnail: BLACKJACK_CONFIG.THUMBNAILS.DEALING,
              fields: [
                {
                  name: BLACKJACK_MESSAGES.DEALING.FIELDS.DEALER_CARDS,
                  value: BLACKJACK_MESSAGES.DEALING.PLACEHOLDER,
                  inline: false
                },
                {
                  name: BLACKJACK_MESSAGES.DEALING.FIELDS.PLAYER_CARDS,
                  value: `${formatPlayerCards(partialPlayerCards)}\n${i < gameState.playerCards.length - 1 ? BLACKJACK_MESSAGES.DEALING.DEALING_CARD : `**Điểm: ${gameState.playerScore}**`}`,
                  inline: false
                }
              ]
            });

            await interaction.editReply({ embeds: [dealingEmbed] });
          }

          // Animation chia bài cho nhà cái
          for (let i = 0; i < gameState.dealerCards.length; i++) {
            await new Promise(resolve => setTimeout(resolve, BLACKJACK_CONFIG.DEALING_DELAY_MS));

            // Khi đang chia bài, luôn ẩn lá bài thứ 2 của nhà cái
            // Chỉ hiển thị lá đầu tiên + 🂠 **Ẩn** khi có từ 2 lá trở lên
            let dealerCardsDisplay;
            if (i === 0) {
              // Lá đầu tiên: hiển thị bình thường
              dealerCardsDisplay = formatDealerCards([gameState.dealerCards[0]]);
            } else {
              // Từ lá thứ 2 trở đi: chỉ hiển thị lá đầu tiên + 🂠 **Ẩn**
              const firstCard = gameState.dealerCards[0];
              dealerCardsDisplay = `${firstCard.emoji} **${firstCard.name}**  🂠 **Ẩn**`;
            }

            const isLastCard = i === gameState.dealerCards.length - 1;
            const dealingEmbed = createInfoEmbed({
              title: BLACKJACK_MESSAGES.DEALING.TITLE,
              thumbnail: BLACKJACK_CONFIG.THUMBNAILS.DEALING,
              fields: [
                {
                  name: BLACKJACK_MESSAGES.DEALING.FIELDS.DEALER_CARDS,
                  value: `${dealerCardsDisplay}\n${isLastCard ? `**Điểm: ${gameState.dealerScore}** (1 lá ẩn)` : BLACKJACK_MESSAGES.DEALING.DEALING_CARD}`,
                  inline: false
                },
                {
                  name: BLACKJACK_MESSAGES.DEALING.FIELDS.PLAYER_CARDS,
                  value: `${formatPlayerCards(gameState.playerCards)}\n**Điểm: ${gameState.playerScore}**`,
                  inline: false
                }
              ]
            });

            await interaction.editReply({ embeds: [dealingEmbed] });
          }

          // Hiển thị game state với layout mới (giống bàn chơi thật)
          // Layout: Nhà cái ở trên, người chơi ở dưới
          const sentMessage = await interaction.editReply({
            embeds: [
              createInfoEmbed({
                title: BLACKJACK_MESSAGES.GAME_STATE.PLAYER_TURN.TITLE,
                thumbnail: BLACKJACK_CONFIG.THUMBNAILS.PLAYER_TURN,
                fields: [
                  {
                    name: BLACKJACK_MESSAGES.GAME_STATE.FIELDS.DEALER_CARDS,
                    value: `${formatDealerCards(gameState.dealerCards, true)}\n**Điểm: ${gameState.dealerScore}** (1 lá ẩn)`,
                    inline: false
                  },
                  {
                    name: BLACKJACK_MESSAGES.GAME_STATE.FIELDS.PLAYER_CARDS,
                    value: `${formatPlayerCards(gameState.playerCards)}\n**Điểm: ${gameState.playerScore}**`,
                    inline: false
                  },
                  {
                    name: BLACKJACK_MESSAGES.GAME_STATE.FIELDS.BET_AMOUNT,
                    value: `${betAmount.toLocaleString('vi-VN')} ${COIN_CONFIG.EMOJI_MIXX_COIN}`,
                    inline: true
                  },
                  {
                    name: BLACKJACK_MESSAGES.GAME_STATE.FIELDS.BALANCE,
                    value: `${newBalance.toLocaleString('vi-VN')} ${COIN_CONFIG.EMOJI_MIXX_COIN}`,
                    inline: true
                  },
                  {
                    name: BLACKJACK_MESSAGES.GAME_STATE.FIELDS.STATUS,
                    value: BLACKJACK_MESSAGES.GAME_STATE.FIELDS.WAITING_ACTION,
                    inline: false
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
          const gameCollector = sentMessage.createMessageComponentCollector({
            filter: i => i.user.id === message.author.id,
            time: BLACKJACK_CONFIG.ACTION_TIMEOUT
          });

          gameCollector.on('end', (collected, reason) => {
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
        }
      });

      // Xử lý khi collector timeout (không có interaction)
      collector.on('end', (collected, reason) => {
        if (reason === 'time' && collected.size === 0) {
          // Timeout mà không có interaction nào - không làm gì cả
        }
      });
    } catch (error) {
      logger.error('[BLACKJACK] Command error', error, {
        module: 'BlackjackCommand',
        function: 'execute',
        user: message.author?.id
      });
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
