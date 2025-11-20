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
import { logger } from '../../../../utils/logger.js';
import {
  formatCoinAmount,
  parseMultipleBets,
  formatGameBoard,
  formatRollingResult,
  formatBetResults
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
      // Kiểm tra arguments cơ bản: cần ít nhất 2 args (face và amount)
      if (!args[0] || !args[1]) {
        return message.reply({
          embeds: [
            createErrorEmbed({
              title: BAUCUA_MESSAGES.ERRORS.MISSING_ARGUMENTS.title,
              description: BAUCUA_MESSAGES.ERRORS.MISSING_ARGUMENTS.description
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
        const errorMessages = BAUCUA_MESSAGES.ERRORS;

        // Map error codes to message handlers
        const errorHandlers = {
          INVALID_FORMAT: () => ({
            title: errorMessages.INVALID_FORMAT.title,
            description: errorMessages.INVALID_FORMAT.description
          }),
          MISSING_ARGUMENTS: () => ({
            title: errorMessages.MISSING_ARGUMENTS.title,
            description: errorMessages.MISSING_ARGUMENTS.description
          }),
          INVALID_FACE: () => ({
            title: errorMessages.INVALID_FACE.title,
            description: errorMessages.INVALID_FACE.description
          }),
          DUPLICATE_FACE: () => ({
            title: errorMessages.DUPLICATE_FACE.title,
            description: errorMessages.DUPLICATE_FACE.description(parseResult.duplicateFace)
          }),
          ALL_SINGLE_FACE_ONLY: () => ({
            title: errorMessages.ALL_SINGLE_FACE_ONLY.title,
            description: errorMessages.ALL_SINGLE_FACE_ONLY.description
          }),
          MISSING_BET: () => ({
            title: errorMessages.INVALID_BET_AMOUNT.title,
            description: errorMessages.INVALID_BET_AMOUNT.description
          }),
          INVALID_AMOUNT: () => ({
            title: errorMessages.INVALID_BET_AMOUNT.title,
            description: errorMessages.INVALID_BET_AMOUNT.description
          }),
          BET_TOO_SMALL: () => ({
            title: errorMessages.BET_TOO_SMALL.title,
            description: errorMessages.BET_TOO_SMALL.description(
              parseResult.minBet || BAUCUA_CONFIG.MIN_BET
            )
          }),
          INSUFFICIENT_BALANCE: () => ({
            title: errorMessages.INSUFFICIENT_BALANCE.title,
            description: errorMessages.INSUFFICIENT_BALANCE.description(
              parseResult.userBalance || userBalance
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

      // Parse thành công, lấy thông tin bets
      const bets = parseResult.bets;
      const totalBetAmount = parseResult.totalAmount;

      // Format bàn chơi
      const gameBoard = formatGameBoard(bets, COIN_CONFIG.EMOJI_MIXX_COIN);

      // Tạo embed xác nhận
      const confirmEmbed = createWarningEmbed({
        title: BAUCUA_MESSAGES.SUCCESS.CONFIRMATION.title,
        thumbnail: BAUCUA_CONFIG.THUMBNAILS.CONFIRMATION,
        fields: [
          {
            name: BAUCUA_MESSAGES.SUCCESS.CONFIRMATION.BET_FACES_FIELD,
            value: gameBoard,
            inline: false
          },
          {
            name: BAUCUA_MESSAGES.SUCCESS.CONFIRMATION.BALANCE_LABEL,
            value: `${userBalance.toLocaleString('vi-VN')} ${COIN_CONFIG.EMOJI_MIXX_COIN}`,
            inline: false
          },
          {
            name: BAUCUA_MESSAGES.SUCCESS.CONFIRMATION.TOTAL_BET_LABEL,
            value: `${totalBetAmount.toLocaleString('vi-VN')} ${COIN_CONFIG.EMOJI_MIXX_COIN}`,
            inline: false
          },
          {
            name: BAUCUA_MESSAGES.SUCCESS.CONFIRMATION.BALANCE_AFTER_BET_LABEL,
            value: `${(userBalance - totalBetAmount).toLocaleString('vi-VN')} ${COIN_CONFIG.EMOJI_MIXX_COIN}`,
            inline: false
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
      // max: chỉ lấy 1 interaction đầu tiên
      const collector = confirmMessage.createMessageComponentCollector({
        filter: i => i.user.id === message.author.id,
        time: BAUCUA_CONFIG.CONFIRMATION_TIMEOUT,
        max: 1
      });

      // Xử lý khi user click button
      collector.on('collect', async interaction => {
        // User click Hủy - chỉ cần update message, không cần unlock vì chưa có lock
        if (interaction.customId === `baucua_cancel_${message.author.id}`) {
          return interaction.update({
            embeds: [
              createWarningEmbed({
                title: BAUCUA_MESSAGES.SUCCESS.CANCELLED.title,
                description: BAUCUA_MESSAGES.SUCCESS.CANCELLED.description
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
                    title: BAUCUA_MESSAGES.ERRORS.ALREADY_PLAYING.title,
                    description: BAUCUA_MESSAGES.ERRORS.ALREADY_PLAYING.description
                  })
                ],
                components: []
              });
            }

            // Các lỗi khác (DATABASE_ERROR, SYSTEM_ERROR, etc.)
            return interaction.editReply({
              embeds: [
                createErrorEmbed({
                  title: BAUCUA_MESSAGES.ERRORS.SYSTEM_ERROR.title,
                  description: BAUCUA_MESSAGES.ERRORS.SYSTEM_ERROR.description
                })
              ],
              components: []
            });
          }

          // Game thành công, lấy dữ liệu kết quả
          const gameData = gameResult.data;

          // Hiển thị loading embed trước khi bắt đầu rolling effect
          const loadingEmbed = createInfoEmbed({
            title: BAUCUA_MESSAGES.INFO.ROLLING.title,
            thumbnail: BAUCUA_CONFIG.THUMBNAILS.ROLLING,
            fields: [
              {
                name: BAUCUA_MESSAGES.INFO.ROLLING.BET_FACES_FIELD,
                value: gameBoard,
                inline: false
              },
              {
                name: BAUCUA_MESSAGES.INFO.ROLLING.RESULT_FIELD,
                value: BAUCUA_MESSAGES.INFO.ROLLING.RESULT_PLACEHOLDER,
                inline: false
              }
            ]
          });

          await interaction.editReply({ embeds: [loadingEmbed], components: [] });

          // Rolling effect: hiển thị từng mặt một với delay
          for (let i = 0; i < 3; i++) {
            await new Promise(resolve => setTimeout(resolve, BAUCUA_CONFIG.ROLLING_DELAY_MS));

            const partialFaces = gameData.resultFaces.slice(0, i + 1);
            const rollingResult = formatRollingResult(partialFaces, i < 2);

            const rollingEmbed = createInfoEmbed({
              title: BAUCUA_MESSAGES.INFO.ROLLING.title,
              thumbnail: BAUCUA_CONFIG.THUMBNAILS.ROLLING,
              fields: [
                {
                  name: BAUCUA_MESSAGES.INFO.ROLLING.BET_FACES_FIELD,
                  value: gameBoard,
                  inline: false
                },
                {
                  name: BAUCUA_MESSAGES.INFO.ROLLING.RESULT_FIELD,
                  value: rollingResult,
                  inline: false
                }
              ]
            });

            await interaction.editReply({ embeds: [rollingEmbed] });
          }

          // Sau khi rolling xong, hiển thị kết quả cuối cùng
          const finalRollingResult = formatRollingResult(gameData.resultFaces, false);
          const betResultsText = formatBetResults(gameData.betResults, COIN_CONFIG.EMOJI_MIXX_COIN);

          // Xác định màu embed dựa trên kết quả
          const isWin = gameData.totalCoinChange > 0;
          const resultEmbed = isWin ? createSuccessEmbed : createWarningEmbed;

          // Thumbnail dựa trên kết quả
          const thumbnailUrl = isWin ? BAUCUA_CONFIG.THUMBNAILS.WIN : BAUCUA_CONFIG.THUMBNAILS.LOSE;

          const finalEmbed = resultEmbed({
            title: BAUCUA_MESSAGES.SUCCESS.GAME_FINAL.title,
            thumbnail: thumbnailUrl,
            fields: [
              {
                name: BAUCUA_MESSAGES.SUCCESS.GAME_FINAL.BET_FACES_FIELD,
                value: gameBoard,
                inline: false
              },
              {
                name: BAUCUA_MESSAGES.SUCCESS.GAME_FINAL.ROLLING_RESULT_FIELD,
                value: finalRollingResult,
                inline: false
              },
              {
                name: BAUCUA_MESSAGES.SUCCESS.GAME_FINAL.DETAILS_FIELD,
                value: betResultsText || BAUCUA_MESSAGES.SUCCESS.GAME_FINAL.NO_BETS_TEXT,
                inline: false
              },
              {
                name: BAUCUA_MESSAGES.SUCCESS.GAME_FINAL.CHANGE_FIELD,
                value: formatCoinAmount(gameData.totalCoinChange, COIN_CONFIG.EMOJI_MIXX_COIN),
                inline: true
              },
              {
                name: BAUCUA_MESSAGES.SUCCESS.GAME_FINAL.NEW_BALANCE_FIELD,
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
                  title: BAUCUA_MESSAGES.INFO.TIMEOUT.title,
                  description: BAUCUA_MESSAGES.INFO.TIMEOUT.description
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
            title: BAUCUA_MESSAGES.ERRORS.SYSTEM_ERROR.title,
            description: BAUCUA_MESSAGES.ERRORS.SYSTEM_ERROR.description
          })
        ]
      });
    }
  }
};
