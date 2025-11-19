// External dependencies
import {
  createErrorEmbed,
  createSuccessEmbed,
  createWarningEmbed
} from '../../../../utils/createEmbed.js';
import { ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js';

// Feature imports
import { baucuaService } from '../services/index.js';
import { cacheRepository } from '../repositories/index.js';
import { BAUCUA_MESSAGES } from '../utils/messages.js';
import { getFaceEmoji, getFaceName } from '../utils/constants.js';
import { logger } from '../../../../utils/logger.js';
import {
  formatCoinAmount,
  formatResultFaces,
  formatPartialResultFaces,
  parseMultipleBets
} from '../utils/helpers.js';
import { COIN_CONFIG } from '../../../coin/utils/config.js';
import { BAUCUA_CONFIG } from '../utils/config.js';
import { userRepository } from '../../../coin/repositories/index.js';
import { createInfoEmbed } from '../../../../utils/createEmbed.js';

export default {
  name: 'baucua',
  aliases: ['bc'],
  description: 'Đặt cược coin vào một hoặc nhiều mặt Bầu Cua',

  async execute(message, args) {
    try {
      // Validate arguments
      if (!args[0] || !args[1]) {
        return message.reply({
          embeds: [
            createErrorEmbed({
              title: BAUCUA_MESSAGES.ERRORS.MISSING_ARGUMENTS.TITLE,
              description: BAUCUA_MESSAGES.ERRORS.MISSING_ARGUMENTS.DESCRIPTION
            })
          ]
        });
      }

      // Get user balance
      const userBalance = await userRepository.getUserBalance(message.author.id);

      // Parse multiple bets
      const parseResult = parseMultipleBets(args, userBalance, BAUCUA_CONFIG.MIN_BET);

      if (!parseResult.success) {
        const error = parseResult.error;

        if (error === 'INVALID_FORMAT') {
          return message.reply({
            embeds: [
              createErrorEmbed({
                title: BAUCUA_MESSAGES.ERRORS.INVALID_FORMAT.TITLE,
                description: BAUCUA_MESSAGES.ERRORS.INVALID_FORMAT.DESCRIPTION
              })
            ]
          });
        }

        if (error === 'MISSING_ARGUMENTS') {
          return message.reply({
            embeds: [
              createErrorEmbed({
                title: BAUCUA_MESSAGES.ERRORS.MISSING_ARGUMENTS.TITLE,
                description: BAUCUA_MESSAGES.ERRORS.MISSING_ARGUMENTS.DESCRIPTION
              })
            ]
          });
        }

        if (error === 'INVALID_FACE') {
          return message.reply({
            embeds: [
              createErrorEmbed({
                title: BAUCUA_MESSAGES.ERRORS.INVALID_FACE.TITLE,
                description: BAUCUA_MESSAGES.ERRORS.INVALID_FACE.DESCRIPTION
              })
            ]
          });
        }

        if (error === 'DUPLICATE_FACE') {
          return message.reply({
            embeds: [
              createErrorEmbed({
                title: BAUCUA_MESSAGES.ERRORS.DUPLICATE_FACE.TITLE,
                description: BAUCUA_MESSAGES.ERRORS.DUPLICATE_FACE.DESCRIPTION(
                  parseResult.duplicateFace
                )
              })
            ]
          });
        }

        if (error === 'ALL_SINGLE_FACE_ONLY') {
          return message.reply({
            embeds: [
              createErrorEmbed({
                title: BAUCUA_MESSAGES.ERRORS.ALL_SINGLE_FACE_ONLY.TITLE,
                description: BAUCUA_MESSAGES.ERRORS.ALL_SINGLE_FACE_ONLY.DESCRIPTION
              })
            ]
          });
        }

        if (error === 'MISSING_BET' || error === 'INVALID_AMOUNT') {
          return message.reply({
            embeds: [
              createErrorEmbed({
                title: BAUCUA_MESSAGES.ERRORS.INVALID_BET_AMOUNT.TITLE,
                description: BAUCUA_MESSAGES.ERRORS.INVALID_BET_AMOUNT.DESCRIPTION
              })
            ]
          });
        }

        if (error === 'BET_TOO_SMALL') {
          return message.reply({
            embeds: [
              createErrorEmbed({
                title: BAUCUA_MESSAGES.ERRORS.BET_TOO_SMALL.TITLE,
                description: BAUCUA_MESSAGES.ERRORS.BET_TOO_SMALL.DESCRIPTION(
                  parseResult.minBet || BAUCUA_CONFIG.MIN_BET
                )
              })
            ]
          });
        }

        if (error === 'INSUFFICIENT_BALANCE') {
          return message.reply({
            embeds: [
              createErrorEmbed({
                title: BAUCUA_MESSAGES.ERRORS.INSUFFICIENT_BALANCE.TITLE,
                description: BAUCUA_MESSAGES.ERRORS.INSUFFICIENT_BALANCE.DESCRIPTION(
                  parseResult.userBalance || userBalance
                )
              })
            ]
          });
        }
      }

      const bets = parseResult.bets;
      const totalBetAmount = parseResult.totalAmount;

      // Format bet details for confirmation
      const betDetails = bets
        .map(
          bet =>
            `${getFaceEmoji(bet.face)} ${getFaceName(bet.face)}: ${bet.amount.toLocaleString('vi-VN')} ${COIN_CONFIG.EMOJI_MIXX_COIN}`
        )
        .join('\n');

      // Show confirmation embed
      const confirmEmbed = createWarningEmbed({
        title: BAUCUA_MESSAGES.SUCCESS.CONFIRMATION.TITLE,
        description: BAUCUA_MESSAGES.SUCCESS.CONFIRMATION.DESCRIPTION,
        fields: [
          {
            name: BAUCUA_MESSAGES.SUCCESS.CONFIRMATION.BET_DETAILS_FIELD,
            value: betDetails,
            inline: false
          },
          {
            name: BAUCUA_MESSAGES.SUCCESS.CONFIRMATION.TOTAL_BET_FIELD,
            value: `${totalBetAmount.toLocaleString('vi-VN')} ${COIN_CONFIG.EMOJI_MIXX_COIN}`,
            inline: true
          },
          {
            name: 'Số dư hiện tại',
            value: `${userBalance.toLocaleString('vi-VN')} ${COIN_CONFIG.EMOJI_MIXX_COIN}`,
            inline: true
          }
        ]
      });

      const confirmButtons = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId(`baucua_confirm_${message.author.id}`)
          .setLabel('Xác nhận')
          .setStyle(ButtonStyle.Success),
        new ButtonBuilder()
          .setCustomId(`baucua_cancel_${message.author.id}`)
          .setLabel('Hủy')
          .setStyle(ButtonStyle.Danger)
      );

      const confirmMessage = await message.reply({
        embeds: [confirmEmbed],
        components: [confirmButtons]
      });

      // Handle button interaction
      const collector = confirmMessage.createMessageComponentCollector({
        filter: i => i.user.id === message.author.id,
        time: BAUCUA_CONFIG.CONFIRMATION_TIMEOUT,
        max: 1
      });

      collector.on('collect', async interaction => {
        if (interaction.customId === `baucua_cancel_${message.author.id}`) {
          return interaction.update({
            embeds: [
              createWarningEmbed({
                title: BAUCUA_MESSAGES.SUCCESS.CANCELLED.TITLE,
                description: BAUCUA_MESSAGES.SUCCESS.CANCELLED.DESCRIPTION
              })
            ],
            components: []
          });
        }

        if (interaction.customId === `baucua_confirm_${message.author.id}`) {
          await interaction.deferUpdate();

          // Play game
          const gameResult = await baucuaService.playGame(message.author.id, bets);

          if (!gameResult.success) {
            const error = gameResult.error;

            if (error === 'ALREADY_PLAYING') {
              return interaction.editReply({
                embeds: [
                  createErrorEmbed({
                    title: BAUCUA_MESSAGES.ERRORS.ALREADY_PLAYING.TITLE,
                    description: BAUCUA_MESSAGES.ERRORS.ALREADY_PLAYING.DESCRIPTION
                  })
                ],
                components: []
              });
            }

            return interaction.editReply({
              embeds: [
                createErrorEmbed({
                  title: BAUCUA_MESSAGES.ERRORS.SYSTEM_ERROR.TITLE,
                  description: BAUCUA_MESSAGES.ERRORS.SYSTEM_ERROR.DESCRIPTION
                })
              ],
              components: []
            });
          }

          const gameData = gameResult.data;

          // Gửi message "Đang quay..." ban đầu
          const loadingEmbed = createInfoEmbed({
            title: '🎲 Đang quay...',
            description: 'Đang xử lý kết quả...',
            fields: [
              {
                name: BAUCUA_MESSAGES.SUCCESS.CONFIRMATION.BET_DETAILS_FIELD,
                value: betDetails,
                inline: false
              },
              {
                name: BAUCUA_MESSAGES.SUCCESS.CONFIRMATION.TOTAL_BET_FIELD,
                value: `${totalBetAmount.toLocaleString('vi-VN')} ${COIN_CONFIG.EMOJI_MIXX_COIN}`,
                inline: true
              }
            ]
          });

          await interaction.editReply({ embeds: [loadingEmbed], components: [] });

          // Hiển thị từng mặt một với delay
          for (let i = 0; i < 3; i++) {
            await new Promise(resolve => setTimeout(resolve, BAUCUA_CONFIG.ROLLING_DELAY_MS));

            // Tạo partial result với i+1 mặt đầu tiên
            const partialFaces = gameData.resultFaces.slice(0, i + 1);
            const partialFormatted = formatPartialResultFaces(partialFaces, i < 2);

            const rollingEmbed = createInfoEmbed({
              title: '🎲 Đang quay...',
              fields: [
                {
                  name: BAUCUA_MESSAGES.SUCCESS.CONFIRMATION.BET_DETAILS_FIELD,
                  value: betDetails,
                  inline: false
                },
                {
                  name: BAUCUA_MESSAGES.SUCCESS.GAME_RESULT.RESULT_FIELD,
                  value: partialFormatted,
                  inline: false
                }
              ]
            });

            await interaction.editReply({ embeds: [rollingEmbed] });
          }

          // Sau khi quay xong, hiển thị kết quả cuối cùng
          const finalFormattedFaces = formatResultFaces(gameData.resultFaces);

          // Format bet results
          const betResultsText = gameData.betResults
            .map(result => {
              if (result.isWin) {
                // Thắng: hiển thị số tiền thắng (winnings)
                return `${getFaceEmoji(result.face)} ${getFaceName(result.face)} x${result.count}: +${result.winnings.toLocaleString('vi-VN')} ${COIN_CONFIG.EMOJI_MIXX_COIN}`;
              } else {
                // Thua: hiển thị số tiền mất (betAmount)
                return `${getFaceEmoji(result.face)} ${getFaceName(result.face)}: -${result.amount.toLocaleString('vi-VN')} ${COIN_CONFIG.EMOJI_MIXX_COIN}`;
              }
            })
            .join('\n');

          const finalEmbed = createSuccessEmbed({
            title: BAUCUA_MESSAGES.SUCCESS.GAME_RESULT.TITLE,
            fields: [
              {
                name: BAUCUA_MESSAGES.SUCCESS.CONFIRMATION.BET_DETAILS_FIELD,
                value: betDetails,
                inline: false
              },
              {
                name: BAUCUA_MESSAGES.SUCCESS.GAME_RESULT.RESULT_FIELD,
                value: finalFormattedFaces,
                inline: false
              },
              {
                name: 'Kết quả từng mặt',
                value: betResultsText,
                inline: false
              },
              {
                name: 'Tổng coin lời/lỗ',
                value: formatCoinAmount(gameData.totalCoinChange, COIN_CONFIG.EMOJI_MIXX_COIN),
                inline: true
              },
              {
                name: BAUCUA_MESSAGES.SUCCESS.GAME_RESULT.CURRENT_BALANCE_FIELD,
                value: `${gameData.newBalance.toLocaleString('vi-VN')} ${COIN_CONFIG.EMOJI_MIXX_COIN}`,
                inline: true
              }
            ]
          });

          await interaction.editReply({ embeds: [finalEmbed] });
        }
      });

      collector.on('end', (collected, reason) => {
        if (reason === 'time') {
          // Unlock user khi timeout để tránh lock bị giữ lại
          cacheRepository.unlock(message.author.id);

          confirmMessage
            .edit({
              embeds: [
                createWarningEmbed({
                  title: 'Hết thời gian',
                  description: 'Bạn đã không xác nhận đặt cược trong thời gian quy định.'
                })
              ],
              components: []
            })
            .catch(() => {});
        }
      });
    } catch (error) {
      logger.error('[BAUCUA] Command error', error, {
        module: 'BaucuaCommand',
        function: 'execute',
        user: message.author?.id
      });
      await message.reply({
        embeds: [
          createErrorEmbed({
            title: BAUCUA_MESSAGES.ERRORS.SYSTEM_ERROR.TITLE,
            description: BAUCUA_MESSAGES.ERRORS.SYSTEM_ERROR.DESCRIPTION
          })
        ]
      });
    }
  }
};
