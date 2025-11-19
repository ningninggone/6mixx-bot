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

      // Format bàn chơi
      const gameBoard = formatGameBoard(bets, COIN_CONFIG.EMOJI_MIXX_COIN);

      // Tạo embed xác nhận
      const confirmEmbed = createWarningEmbed({
        title: 'Xác nhận đặt cược',
        thumbnail:
          'https://media4.giphy.com/media/v1.Y2lkPTc5MGI3NjExaHY5YWIyMHN0YTA3b3BzbXp0ZmIyNHcweW80dGF2aTKBM2Af9KHdAbE7JUAS8Mno1TZvNsq6o6CnaWZfYnlfaWQmY3Q9Zw/k4Q5Jx4gRC23nBUa72/giphy.gif',
        fields: [
          {
            name: 'Các mặt đã cược',
            value: gameBoard,
            inline: false
          },
          {
            name: 'Tổng cược',
            value: `${totalBetAmount.toLocaleString('vi-VN')} ${COIN_CONFIG.EMOJI_MIXX_COIN}`,
            inline: true
          },
          {
            name: 'Số dư',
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
            title: 'Đang quay...',
            thumbnail:
              'https://media2.giphy.com/media/v1.Y2lkPTc5MGI3NjExYWFmbW5lanp4OWliM2s0OTKBM2Af9KHdAbE7JUAS8Mno1TZvNsq6o6ClcD12MV9pbnRlcm5hbF9naWZfYnlfaWQmY3Q9Zw/0KiC2Cb6e6U3ihd8YE/giphy.gif',
            fields: [
              {
                name: 'Các mặt đặt cược',
                value: gameBoard,
                inline: false
              },
              {
                name: 'Kết quả',
                value: 'Đang quay...',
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
              title: 'Đang quay...',
              thumbnail:
                'https://media2.giphy.com/media/v1.Y2lkPTc5MGI3NjExYWFmbW5lanp4OWliM2s0OTKBM2Af9KHdAbE7JUAS8Mno1TZvNsq6o6ClcD12MV9pbnRlcm5hbF9naWZfYnlfaWQmY3Q9Zw/0KiC2Cb6e6U3ihd8YE/giphy.gif',
              fields: [
                {
                  name: 'Các mặt đặt cược',
                  value: gameBoard,
                  inline: false
                },
                {
                  name: 'Kết quả',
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
          const thumbnailUrl = isWin
            ? 'https://media1.giphy.com/media/v1.Y2lkPTKBM2Af9KHdAbE7JUAS8Mno1TZvNsq6o6C0bnpjMHFuZG5xaTKBM2Af9KHdAbE7JUAS8Mno1TZvNsq6o6ChbF9naWZfYnlfaWQmY3Q9Zw/Ua8PsXszOAToBDlzLU/giphy.gif'
            : 'https://media0.giphy.com/media/v1.Y2lkPTKBM2Af9KHdAbE7JUAS8Mno1TZvNsq6o6CtOTVpdW9jc3BlaGo5NDV0NnR6ZHptcCZlcD12MV9pbnRlcm5hbF9naWZfYnlfaWQmY3Q9Zw/lgrZbtfFncDdVufkec/giphy.gif';

          const finalEmbed = resultEmbed({
            title: isWin ? 'Kết quả - Bạn thắng!' : 'Kết quả - Bạn thua',
            thumbnail: thumbnailUrl,
            fields: [
              {
                name: 'Các mặt đặt cược',
                value: gameBoard,
                inline: false
              },
              {
                name: 'Kết quả quay',
                value: finalRollingResult,
                inline: false
              },
              {
                name: 'Chi tiết',
                value: betResultsText || 'Không có cược nào',
                inline: false
              },
              {
                name: 'Thay đổi',
                value: formatCoinAmount(gameData.totalCoinChange, COIN_CONFIG.EMOJI_MIXX_COIN),
                inline: true
              },
              {
                name: 'Số dư mới',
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
