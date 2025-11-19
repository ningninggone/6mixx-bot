import {
  createErrorEmbed,
  createSuccessEmbed,
  createWarningEmbed,
  createInfoEmbed
} from '../../../../utils/createEmbed.js';
import { ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js';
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

export default {
  name: 'baucua',
  aliases: ['bc'],
  description: 'Đặt cược coin vào một hoặc nhiều mặt Bầu Cua',

  async execute(message, args) {
    try {
      // Kiểm tra arguments cơ bản: cần ít nhất MIN_ARGS_REQUIRED args (face và amount)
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

      // Lấy số dư user để validate và parse bets
      const userBalance = await userRepository.getUserBalance(message.author.id);
      const parseResult = parseMultipleBets(args, userBalance, BAUCUA_CONFIG.MIN_BET);

      // Xử lý các lỗi validation từ parseMultipleBets
      // Mỗi error code tương ứng với một loại lỗi cụ thể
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

      // Parse thành công, lấy thông tin bets
      const bets = parseResult.bets;
      const totalBetAmount = parseResult.totalAmount;

      // Format danh sách cược để hiển thị trong embed
      const betDetails = bets
        .map(
          bet =>
            `${getFaceEmoji(bet.face)} ${getFaceName(bet.face)}: ${bet.amount.toLocaleString('vi-VN')} ${COIN_CONFIG.EMOJI_MIXX_COIN}`
        )
        .join('\n');

      // Tạo embed xác nhận với thông tin cược và số dư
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

      // Tạo buttons xác nhận/hủy với customId chứa userId để tránh conflict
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

      // Gửi message xác nhận và lưu reference để có thể edit sau
      const confirmMessage = await message.reply({
        embeds: [confirmEmbed],
        components: [confirmButtons]
      });

      // Tạo collector để lắng nghe button interactions
      // filter: chỉ chấp nhận interaction từ user gửi command
      // time: timeout sau CONFIRMATION_TIMEOUT ms
      // max: chỉ lấy MAX_INTERACTIONS interaction đầu tiên
      const collector = confirmMessage.createMessageComponentCollector({
        filter: i => i.user.id === message.author.id,
        time: BAUCUA_CONFIG.CONFIRMATION_TIMEOUT,
        max: BAUCUA_CONFIG.MAX_INTERACTIONS
      });

      // Xử lý khi user click button
      collector.on('collect', async interaction => {
        // User click Hủy - chỉ cần update message, không cần unlock vì chưa có lock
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

        // User click Xác nhận - bắt đầu chơi game
        if (interaction.customId === `baucua_confirm_${message.author.id}`) {
          // deferUpdate để tránh timeout khi xử lý game
          await interaction.deferUpdate();
          const gameResult = await baucuaService.playGame(message.author.id, bets);

          // Xử lý lỗi từ game service
          if (!gameResult.success) {
            const error = gameResult.error;

            // Lỗi user đang chơi game khác (bị lock)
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

            // Các lỗi khác (DATABASE_ERROR, SYSTEM_ERROR, etc.)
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

          // Game thành công, lấy dữ liệu kết quả
          const gameData = gameResult.data;

          // Hiển thị loading embed trước khi bắt đầu rolling effect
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

          // Rolling effect: hiển thị từng mặt một với delay
          // Lặp NUM_FACES_TO_ROLL lần để hiển thị các mặt lần lượt
          for (let i = 0; i < BAUCUA_CONFIG.NUM_FACES_TO_ROLL; i++) {
            // Delay giữa mỗi lần hiển thị để tạo hiệu ứng quay
            await new Promise(resolve => setTimeout(resolve, BAUCUA_CONFIG.ROLLING_DELAY_MS));

            // Lấy i+1 mặt đầu tiên từ kết quả (slice(0, 1), slice(0, 2), slice(0, 3))
            const partialFaces = gameData.resultFaces.slice(0, i + 1);
            // Format với placeholder nếu chưa hiển thị đủ NUM_FACES_TO_ROLL mặt
            const partialFormatted = formatPartialResultFaces(partialFaces, i < BAUCUA_CONFIG.NUM_FACES_TO_ROLL - 1);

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

          // Sau khi rolling xong, hiển thị kết quả cuối cùng
          const finalFormattedFaces = formatResultFaces(gameData.resultFaces);

          // Format kết quả từng mặt cược:
          // - Nếu thắng: hiển thị số lần xuất hiện và số tiền thắng (winnings)
          // - Nếu thua: hiển thị số tiền đã mất (amount)
          const betResultsText = gameData.betResults
            .map(result => {
              if (result.isWin) {
                return `${getFaceEmoji(result.face)} ${getFaceName(result.face)} x${result.count}: +${result.winnings.toLocaleString('vi-VN')} ${COIN_CONFIG.EMOJI_MIXX_COIN}`;
              } else {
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

      // Xử lý khi collector kết thúc (timeout hoặc đã collect đủ)
      collector.on('end', (collected, reason) => {
        // Nếu timeout: user không click button trong thời gian quy định
        if (reason === 'time') {
          // Unlock user để tránh lock bị giữ lại (phòng trường hợp có race condition)
          cacheRepository.unlock(message.author.id);

          // Update message thông báo hết thời gian
          // catch() để tránh lỗi nếu message đã bị xóa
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
