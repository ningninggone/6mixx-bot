import {
  createErrorEmbed,
  createSuccessEmbed,
  createWarningEmbed,
  createInfoEmbed
} from '../../../../utils/createEmbed.js';
import { ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js';
import { coinflipService } from '../services/index.js';
import { cacheRepository } from '../repositories/index.js';
import { COINFLIP_MESSAGES } from '../utils/messages.js';
import { logger } from '../../../../utils/logger.js';
import { formatCoinAmount, formatFlipResult } from '../utils/helpers.js';
import { COIN_CONFIG } from '../../../coin/utils/config.js';
import { COINFLIP_CONFIG } from '../utils/config.js';
import { userRepository } from '../../../coin/repositories/index.js';
import { validationService } from '../services/index.js';
import { getFaceEmoji, getFaceName } from '../utils/constants.js';

export default {
  name: 'coinflip',
  aliases: ['cf', 'tung', 'xu'],
  description: 'Đặt cược coin vào một mặt (mặt ngửa hoặc mặt sấp)',

  async execute(message, args) {
    try {
      // Kiểm tra arguments cơ bản: cần ít nhất 2 args (face và amount)
      if (!args[0] || !args[1]) {
        return message.reply({
          embeds: [
            createErrorEmbed({
              title: COINFLIP_MESSAGES.ERRORS.MISSING_ARGUMENTS.TITLE,
              description: COINFLIP_MESSAGES.ERRORS.MISSING_ARGUMENTS.DESCRIPTION
            })
          ]
        });
      }

      // Validate mặt cược
      const faceValidation = validationService.validateFace(args[0]);
      if (!faceValidation.success) {
        return message.reply({
          embeds: [
            createErrorEmbed({
              title: COINFLIP_MESSAGES.ERRORS.INVALID_FACE.TITLE,
              description: COINFLIP_MESSAGES.ERRORS.INVALID_FACE.DESCRIPTION
            })
          ]
        });
      }

      const normalizedFace = faceValidation.normalizedFace;

      // Lấy số dư user để validate
      const userBalance = await userRepository.getUserBalance(message.author.id);

      // Validate số tiền cược
      const betValidation = validationService.validateBetAmount(args[1], userBalance);
      if (!betValidation.success) {
        const error = betValidation.error;
        const errorMessages = COINFLIP_MESSAGES.ERRORS;

        // Map error codes to message handlers
        const errorHandlers = {
          MISSING_BET: () => ({
            title: errorMessages.INVALID_BET_AMOUNT.TITLE,
            description: errorMessages.INVALID_BET_AMOUNT.DESCRIPTION
          }),
          INVALID_AMOUNT: () => ({
            title: errorMessages.INVALID_BET_AMOUNT.TITLE,
            description: errorMessages.INVALID_BET_AMOUNT.DESCRIPTION
          }),
          BET_TOO_SMALL: () => ({
            title: errorMessages.BET_TOO_SMALL.TITLE,
            description: errorMessages.BET_TOO_SMALL.DESCRIPTION(
              betValidation.minBet || COINFLIP_CONFIG.MIN_BET
            )
          }),
          INSUFFICIENT_BALANCE: () => ({
            title: errorMessages.INSUFFICIENT_BALANCE.TITLE,
            description: errorMessages.INSUFFICIENT_BALANCE.DESCRIPTION(
              betValidation.userBalance || userBalance
            )
          })
        };

        const handler = errorHandlers[error];
        if (handler) {
          const messageData = handler();
          return message.reply({
            embeds: [createErrorEmbed(messageData)]
          });
        }
      }

      const betAmount = betValidation.amount;

      // Format mặt cược để hiển thị
      const faceEmoji = getFaceEmoji(normalizedFace);
      const faceName = getFaceName(normalizedFace);
      const betDisplay = `${faceEmoji} **${faceName}** - ${betAmount.toLocaleString('vi-VN')} ${COIN_CONFIG.EMOJI_MIXX_COIN}`;

      // Tạo embed xác nhận
      const confirmEmbed = createWarningEmbed({
        title: COINFLIP_MESSAGES.SUCCESS.CONFIRMATION.TITLE,
        thumbnail: COINFLIP_CONFIG.THUMBNAILS.CONFIRMATION,
        fields: [
          {
            name: COINFLIP_MESSAGES.SUCCESS.CONFIRMATION.BET_FACE_FIELD,
            value: betDisplay,
            inline: false
          },
          {
            name: COINFLIP_MESSAGES.SUCCESS.CONFIRMATION.BALANCE_LABEL,
            value: `${userBalance.toLocaleString('vi-VN')} ${COIN_CONFIG.EMOJI_MIXX_COIN}`,
            inline: false
          },
          {
            name: COINFLIP_MESSAGES.SUCCESS.CONFIRMATION.TOTAL_BET_LABEL,
            value: `${betAmount.toLocaleString('vi-VN')} ${COIN_CONFIG.EMOJI_MIXX_COIN}`,
            inline: false
          },
          {
            name: COINFLIP_MESSAGES.SUCCESS.CONFIRMATION.BALANCE_AFTER_BET_LABEL,
            value: `${(userBalance - betAmount).toLocaleString('vi-VN')} ${COIN_CONFIG.EMOJI_MIXX_COIN}`,
            inline: false
          }
        ]
      });

      // Tạo buttons xác nhận/hủy với customId chứa userId để tránh conflict
      const confirmButtons = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId(`coinflip_confirm_${message.author.id}`)
          .setLabel('Xác nhận')
          .setStyle(ButtonStyle.Success),
        new ButtonBuilder()
          .setCustomId(`coinflip_cancel_${message.author.id}`)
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
      // max: chỉ lấy 1 interaction đầu tiên
      const collector = confirmMessage.createMessageComponentCollector({
        filter: i => i.user.id === message.author.id,
        time: COINFLIP_CONFIG.CONFIRMATION_TIMEOUT,
        max: 1
      });

      // Xử lý khi user click button
      collector.on('collect', async interaction => {
        // User click Hủy - chỉ cần update message, không cần unlock vì chưa có lock
        if (interaction.customId === `coinflip_cancel_${message.author.id}`) {
          return interaction.update({
            embeds: [
              createWarningEmbed({
                title: COINFLIP_MESSAGES.SUCCESS.CANCELLED.TITLE,
                description: COINFLIP_MESSAGES.SUCCESS.CANCELLED.DESCRIPTION
              })
            ],
            components: []
          });
        }

        // User click Xác nhận - bắt đầu chơi game
        if (interaction.customId === `coinflip_confirm_${message.author.id}`) {
          // deferUpdate để tránh timeout khi xử lý game
          await interaction.deferUpdate();
          const gameResult = await coinflipService.playGame(
            message.author.id,
            normalizedFace,
            betAmount
          );

          // Xử lý lỗi từ game service
          if (!gameResult.success) {
            const error = gameResult.error;

            // Lỗi user đang chơi game khác (bị lock)
            if (error === 'ALREADY_PLAYING') {
              return interaction.editReply({
                embeds: [
                  createErrorEmbed({
                    title: COINFLIP_MESSAGES.ERRORS.ALREADY_PLAYING.TITLE,
                    description: COINFLIP_MESSAGES.ERRORS.ALREADY_PLAYING.DESCRIPTION
                  })
                ],
                components: []
              });
            }

            // Lỗi số dư không đủ
            if (error === 'INSUFFICIENT_BALANCE') {
              return interaction.editReply({
                embeds: [
                  createErrorEmbed({
                    title: COINFLIP_MESSAGES.ERRORS.INSUFFICIENT_BALANCE.TITLE,
                    description: COINFLIP_MESSAGES.ERRORS.INSUFFICIENT_BALANCE.DESCRIPTION(
                      gameResult.currentBalance || userBalance
                    )
                  })
                ],
                components: []
              });
            }

            // Các lỗi khác (DATABASE_ERROR, SYSTEM_ERROR, etc.)
            return interaction.editReply({
              embeds: [
                createErrorEmbed({
                  title: COINFLIP_MESSAGES.ERRORS.SYSTEM_ERROR.TITLE,
                  description: COINFLIP_MESSAGES.ERRORS.SYSTEM_ERROR.DESCRIPTION
                })
              ],
              components: []
            });
          }

          // Game thành công, lấy dữ liệu kết quả
          const gameData = gameResult.data;

          // Hiển thị loading embed trước khi bắt đầu flip effect
          const loadingEmbed = createInfoEmbed({
            title: COINFLIP_MESSAGES.INFO.FLIPPING.TITLE,
            thumbnail: COINFLIP_CONFIG.THUMBNAILS.FLIPPING,
            fields: [
              {
                name: COINFLIP_MESSAGES.INFO.FLIPPING.BET_FACE_FIELD,
                value: betDisplay,
                inline: false
              },
              {
                name: COINFLIP_MESSAGES.INFO.FLIPPING.RESULT_FIELD,
                value: COINFLIP_MESSAGES.INFO.FLIPPING.RESULT_PLACEHOLDER,
                inline: false
              }
            ]
          });

          await interaction.editReply({ embeds: [loadingEmbed], components: [] });

          // Flip effect: hiển thị placeholder với delay
          await new Promise(resolve => setTimeout(resolve, COINFLIP_CONFIG.FLIP_DELAY_MS));

          // Sau khi flip xong, hiển thị kết quả cuối cùng
          const finalResult = formatFlipResult(gameData.resultFace, false);

          // Xác định màu embed dựa trên kết quả
          const isWin = gameData.isWin;
          const resultEmbed = isWin ? createSuccessEmbed : createWarningEmbed;

          // Thumbnail dựa trên kết quả
          const thumbnailUrl = isWin
            ? COINFLIP_CONFIG.THUMBNAILS.WIN
            : COINFLIP_CONFIG.THUMBNAILS.LOSE;

          const finalEmbed = resultEmbed({
            title: COINFLIP_MESSAGES.SUCCESS.GAME_FINAL.TITLE,
            thumbnail: thumbnailUrl,
            fields: [
              {
                name: COINFLIP_MESSAGES.SUCCESS.GAME_FINAL.BET_FACE_FIELD,
                value: betDisplay,
                inline: false
              },
              {
                name: COINFLIP_MESSAGES.SUCCESS.GAME_FINAL.RESULT_FIELD,
                value: finalResult,
                inline: false
              },
              {
                name: COINFLIP_MESSAGES.SUCCESS.GAME_FINAL.CHANGE_FIELD,
                value: formatCoinAmount(gameData.coinChange, COIN_CONFIG.EMOJI_MIXX_COIN),
                inline: true
              },
              {
                name: COINFLIP_MESSAGES.SUCCESS.GAME_FINAL.NEW_BALANCE_FIELD,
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
                  title: COINFLIP_MESSAGES.INFO.TIMEOUT.TITLE,
                  description: COINFLIP_MESSAGES.INFO.TIMEOUT.DESCRIPTION
                })
              ],
              components: []
            })
            .catch(() => {});
        }
      });
    } catch (error) {
      logger.error('[COINFLIP] Command error', error, {
        module: 'CoinflipCommand',
        function: 'execute',
        user: message.author?.id
      });
      await message.reply({
        embeds: [
          createErrorEmbed({
            title: COINFLIP_MESSAGES.ERRORS.SYSTEM_ERROR.TITLE,
            description: COINFLIP_MESSAGES.ERRORS.SYSTEM_ERROR.DESCRIPTION
          })
        ]
      });
    }
  }
};
