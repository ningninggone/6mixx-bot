// External dependencies
import { createErrorEmbed, createSuccessEmbed } from '../../../../utils/createEmbed.js';

// Feature imports
import { baucuaService } from '../services/index.js';
import { validationService } from '../services/ValidationService.js';
import { BAUCUA_MESSAGES } from '../utils/messages.js';
import { getFaceEmoji, getFaceName } from '../utils/constants.js';
import { formatCoinAmount } from '../utils/helpers.js';
import { COIN_CONFIG } from '../../../coin/utils/config.js';
import { userRepository } from '../../../coin/repositories/index.js';

export default {
  name: 'baucua',
  aliases: ['bc'],
  description: 'Đặt cược coin vào một trong 6 mặt Bầu Cua',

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

      const faceArg = args[0].toLowerCase().trim();
      const betArg = args[1].trim();

      // Validate face
      const faceValidation = validationService.validateFace(faceArg);
      if (!faceValidation.success) {
        return message.reply({
          embeds: [
            createErrorEmbed({
              title: BAUCUA_MESSAGES.ERRORS.INVALID_FACE.TITLE,
              description: BAUCUA_MESSAGES.ERRORS.INVALID_FACE.DESCRIPTION
            })
          ]
        });
      }

      const selectedFace = faceValidation.normalizedFace;

      // Get user balance
      const userBalance = await userRepository.getUserBalance(message.author.id);

      // Validate bet amount
      const betValidation = validationService.validateBetAmount(betArg, userBalance);
      if (!betValidation.success) {
        const error = betValidation.error;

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
                description: BAUCUA_MESSAGES.ERRORS.BET_TOO_SMALL.DESCRIPTION(betValidation.minBet)
              })
            ]
          });
        }

        if (error === 'INSUFFICIENT_BALANCE') {
          return message.reply({
            embeds: [
              createErrorEmbed({
                title: BAUCUA_MESSAGES.ERRORS.INSUFFICIENT_BALANCE.TITLE,
                description: BAUCUA_MESSAGES.ERRORS.INSUFFICIENT_BALANCE.DESCRIPTION(userBalance)
              })
            ]
          });
        }
      }

      const betAmount = betValidation.amount;

      // Play game
      const gameResult = await baucuaService.playGame(message.author.id, selectedFace, betAmount);

      if (!gameResult.success) {
        const error = gameResult.error;

        if (error === 'ALREADY_PLAYING') {
          return message.reply({
            embeds: [
              createErrorEmbed({
                title: BAUCUA_MESSAGES.ERRORS.ALREADY_PLAYING.TITLE,
                description: BAUCUA_MESSAGES.ERRORS.ALREADY_PLAYING.DESCRIPTION
              })
            ]
          });
        }

        return message.reply({
          embeds: [
            createErrorEmbed({
              title: BAUCUA_MESSAGES.ERRORS.SYSTEM_ERROR.TITLE,
              description: BAUCUA_MESSAGES.ERRORS.SYSTEM_ERROR.DESCRIPTION
            })
          ]
        });
      }

      const gameData = gameResult.data;

      // Build result embed
      const winLossText = gameData.isWin
        ? BAUCUA_MESSAGES.INFO.WIN.DESCRIPTION(gameData.count, gameData.coinChange)
        : BAUCUA_MESSAGES.INFO.LOSE.DESCRIPTION(betAmount);

      const embed = createSuccessEmbed({
        title: BAUCUA_MESSAGES.SUCCESS.GAME_RESULT.TITLE,
        fields: [
          {
            name: BAUCUA_MESSAGES.SUCCESS.GAME_RESULT.BET_FACE_FIELD,
            value: `${getFaceEmoji(selectedFace)} ${getFaceName(selectedFace)}`,
            inline: true
          },
          {
            name: BAUCUA_MESSAGES.SUCCESS.GAME_RESULT.BET_AMOUNT_FIELD,
            value: `${betAmount.toLocaleString('vi-VN')} ${COIN_CONFIG.EMOJI_MIXX_COIN}`,
            inline: true
          },
          {
            name: BAUCUA_MESSAGES.SUCCESS.GAME_RESULT.RESULT_FIELD,
            value: gameData.resultFaces,
            inline: false
          },
          {
            name: BAUCUA_MESSAGES.SUCCESS.GAME_RESULT.WIN_LOSS_FIELD,
            value: winLossText,
            inline: false
          },
          {
            name: BAUCUA_MESSAGES.SUCCESS.GAME_RESULT.COIN_CHANGE_FIELD,
            value: formatCoinAmount(gameData.coinChange, COIN_CONFIG.EMOJI_MIXX_COIN),
            inline: true
          },
          {
            name: BAUCUA_MESSAGES.SUCCESS.GAME_RESULT.CURRENT_BALANCE_FIELD,
            value: `${gameData.newBalance.toLocaleString('vi-VN')} ${COIN_CONFIG.EMOJI_MIXX_COIN}`,
            inline: true
          }
        ]
      });

      await message.reply({ embeds: [embed] });
    } catch (error) {
      console.error('[BAUCUA] Command error:', error);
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
