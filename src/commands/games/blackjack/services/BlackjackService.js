/**
 * Service xử lý logic game Blackjack
 */
import { userRepository } from '../../../coin/repositories/index.js';
import { transactionService } from '../../../coin/services/index.js';
import { cacheRepository } from '../repositories/index.js';
import { validationService } from './ValidationService.js';
import { logger } from '../../../../utils/logger.js';
import {
  createDeck,
  drawCard,
  calculateScore,
  isBust,
  isXiBan,
  isXiLat
} from '../utils/helpers.js';
import { BLACKJACK_CONFIG } from '../utils/config.js';
import { COIN_CONFIG } from '../../../coin/utils/config.js';

class BlackjackService {
  /**
   * Bắt đầu ván game mới
   */
  async startGame(userId, betAmount, messageId, channelId) {
    try {
      // Kiểm tra user đang chơi game khác không
      if (cacheRepository.isLocked(userId) || cacheRepository.hasGame(userId)) {
        return { success: false, error: 'ALREADY_PLAYING' };
      }

      // Thực thi game logic với lock
      return await cacheRepository.withLock(userId, async () => {
        // Lấy số dư user để validate
        const currentBalance = await userRepository.getUserBalance(userId);

        // Validate số tiền cược (phải đủ tiền để cược ban đầu)
        const betValidation = validationService.validateBetAmount(
          betAmount,
          BLACKJACK_CONFIG.MIN_BET,
          currentBalance
        );
        if (!betValidation.success) {
          return betValidation;
        }

        // Trừ số tiền cược
        const removeResult = await userRepository.removeCoins(userId, betAmount);
        if (!removeResult.success) {
          return { success: false, error: 'DATABASE_ERROR' };
        }

        // Tạo và xáo trộn bộ bài
        let deck = createDeck();

        // Chia bài ban đầu
        // Người chơi: INITIAL_CARDS lá
        const playerCards = [];
        for (let i = 0; i < BLACKJACK_CONFIG.INITIAL_CARDS; i++) {
          const drawResult = drawCard(deck);
          deck = drawResult.newDeck;
          playerCards.push(drawResult.card);
        }

        // Nhà cái: INITIAL_CARDS lá (1 lá ẩn)
        const dealerCards = [];
        for (let i = 0; i < BLACKJACK_CONFIG.INITIAL_CARDS; i++) {
          const drawResult = drawCard(deck);
          deck = drawResult.newDeck;
          dealerCards.push({
            ...drawResult.card,
            hidden: i === BLACKJACK_CONFIG.INITIAL_CARDS - 1 // Lá cuối cùng ẩn
          });
        }

        // Tính điểm
        const playerScoreData = calculateScore(playerCards);
        const dealerVisibleCards = dealerCards.filter(c => !c.hidden);
        const dealerScoreData = calculateScore(dealerVisibleCards);

        // Lật lá bài ẩn của nhà cái để kiểm tra điều kiện hòa
        const allDealerCards = dealerCards.map(c => ({ ...c, hidden: false }));
        const dealerScoreDataAll = calculateScore(allDealerCards);

        // Kiểm tra Xì Bàn (2 Át) cho cả người chơi và nhà cái
        const playerXiBan = isXiBan(playerCards);
        const dealerXiBan = isXiBan(allDealerCards);

        // Nếu cả hai đều có Xì Bàn → HÒA
        if (playerXiBan && dealerXiBan) {
          const tempGameState = {
            userId,
            betAmount,
            deck,
            playerCards,
            dealerCards: allDealerCards,
            playerScore: playerScoreData.score,
            dealerScore: dealerScoreDataAll.score,
            state: 'FINISHED',
            messageId,
            channelId,
            createdAt: Date.now()
          };
          cacheRepository.setGame(userId, tempGameState);
          const result = await this.#finishGame(userId, 'PUSH');
          cacheRepository.deleteGame(userId);
          return result;
        }

        // Nếu chỉ người chơi có Xì Bàn → THẮNG x2
        if (playerXiBan) {
          const tempGameState = {
            userId,
            betAmount,
            deck,
            playerCards,
            dealerCards: allDealerCards,
            playerScore: playerScoreData.score,
            dealerScore: dealerScoreDataAll.score,
            state: 'FINISHED',
            messageId,
            channelId,
            createdAt: Date.now()
          };
          cacheRepository.setGame(userId, tempGameState);
          const result = await this.#finishGame(userId, 'XI_BAN');
          cacheRepository.deleteGame(userId);
          return result;
        }

        // Nếu chỉ nhà cái có Xì Bàn → NHÀ CÁI THẮNG
        if (dealerXiBan) {
          const tempGameState = {
            userId,
            betAmount,
            deck,
            playerCards,
            dealerCards: allDealerCards,
            playerScore: playerScoreData.score,
            dealerScore: dealerScoreDataAll.score,
            state: 'FINISHED',
            messageId,
            channelId,
            createdAt: Date.now()
          };
          cacheRepository.setGame(userId, tempGameState);
          const result = await this.#finishGame(userId, 'PLAYER_LOSE');
          cacheRepository.deleteGame(userId);
          return result;
        }

        // Kiểm tra Xì Lát (Át + 10/J/Q/K = 21 với 2 lá) cho cả người chơi và nhà cái
        const playerXiLat = isXiLat(playerCards);
        const dealerXiLat = isXiLat(allDealerCards);

        // Nếu cả hai đều có Xì Lát → HÒA
        if (playerXiLat && dealerXiLat) {
          const tempGameState = {
            userId,
            betAmount,
            deck,
            playerCards,
            dealerCards: allDealerCards,
            playerScore: playerScoreData.score,
            dealerScore: dealerScoreDataAll.score,
            state: 'FINISHED',
            messageId,
            channelId,
            createdAt: Date.now()
          };
          cacheRepository.setGame(userId, tempGameState);
          const result = await this.#finishGame(userId, 'PUSH');
          cacheRepository.deleteGame(userId);
          return result;
        }

        // Nếu chỉ người chơi có Xì Lát → THẮNG x2
        if (playerXiLat) {
          const tempGameState = {
            userId,
            betAmount,
            deck,
            playerCards,
            dealerCards: allDealerCards,
            playerScore: playerScoreData.score,
            dealerScore: dealerScoreDataAll.score,
            state: 'FINISHED',
            messageId,
            channelId,
            createdAt: Date.now()
          };
          cacheRepository.setGame(userId, tempGameState);
          const result = await this.#finishGame(userId, 'XI_LAT');
          cacheRepository.deleteGame(userId);
          return result;
        }

        // Nếu chỉ nhà cái có Xì Lát → NHÀ CÁI THẮNG
        if (dealerXiLat) {
          const tempGameState = {
            userId,
            betAmount,
            deck,
            playerCards,
            dealerCards: allDealerCards,
            playerScore: playerScoreData.score,
            dealerScore: dealerScoreDataAll.score,
            state: 'FINISHED',
            messageId,
            channelId,
            createdAt: Date.now()
          };
          cacheRepository.setGame(userId, tempGameState);
          const result = await this.#finishGame(userId, 'PLAYER_LOSE');
          cacheRepository.deleteGame(userId);
          return result;
        }

        // Kiểm tra người chơi có 21 điểm không (bất kỳ số lá) - thắng ngay
        if (playerScoreData.score === BLACKJACK_CONFIG.BLACKJACK_SCORE) {
          const tempGameState = {
            userId,
            betAmount,
            deck,
            playerCards,
            dealerCards: allDealerCards,
            playerScore: playerScoreData.score,
            dealerScore: dealerScoreDataAll.score,
            state: 'FINISHED',
            messageId,
            channelId,
            createdAt: Date.now()
          };
          cacheRepository.setGame(userId, tempGameState);

          // Kiểm tra nhà cái cũng có 21 không - nếu có thì hòa
          if (dealerScoreDataAll.score === BLACKJACK_CONFIG.BLACKJACK_SCORE) {
            const result = await this.#finishGame(userId, 'PUSH');
            cacheRepository.deleteGame(userId);
            return result;
          }

          const result = await this.#finishGame(userId, 'TWENTY_ONE');
          cacheRepository.deleteGame(userId);
          return result;
        }

        // Kiểm tra nhà cái có 21 điểm không (với cả 2 lá) - nhà cái thắng ngay
        if (dealerScoreDataAll.score === BLACKJACK_CONFIG.BLACKJACK_SCORE) {
          const tempGameState = {
            userId,
            betAmount,
            deck,
            playerCards,
            dealerCards: allDealerCards,
            playerScore: playerScoreData.score,
            dealerScore: dealerScoreDataAll.score,
            state: 'FINISHED',
            messageId,
            channelId,
            createdAt: Date.now()
          };
          cacheRepository.setGame(userId, tempGameState);
          const result = await this.#finishGame(userId, 'PLAYER_LOSE');
          cacheRepository.deleteGame(userId);
          return result;
        }

        // Tạo trạng thái game
        const gameState = {
          userId,
          betAmount,
          deck,
          playerCards,
          dealerCards,
          playerScore: playerScoreData.score,
          dealerScore: dealerScoreData.score,
          state: 'WAITING_ACTION',
          messageId,
          channelId,
          createdAt: Date.now()
        };

        // Lưu trạng thái game
        cacheRepository.setGame(userId, gameState);

        logger.info(`Blackjack game bắt đầu: ${userId} cược ${betAmount} coin`, {
          module: 'BlackjackService',
          function: 'startGame',
          userId,
          betAmount,
          channelId
        });

        return {
          success: true,
          data: {
            gameState,
            newBalance: removeResult.newBalance
          }
        };
      });
    } catch (error) {
      logger.error('[BlackjackService] Error starting game', error, {
        module: 'BlackjackService',
        function: 'startGame',
        userId
      });
      return { success: false, error: 'SYSTEM_ERROR' };
    }
  }

  /**
   * Người chơi rút bài
   */
  async hit(userId) {
    try {
      const game = cacheRepository.getGame(userId);
      const validation = validationService.validateGameState(game, 'WAITING_ACTION');
      if (!validation.success) {
        return validation;
      }

      return await cacheRepository.withLock(userId, async () => {
        // Lấy trạng thái game mới nhất
        const gameState = cacheRepository.getGame(userId);
        if (!gameState) {
          return { success: false, error: 'GAME_NOT_FOUND' };
        }

        // Rút một lá bài
        const drawResult = drawCard(gameState.deck);
        if (!drawResult.card) {
          return { success: false, error: 'DECK_EMPTY' };
        }

        // Thêm lá bài vào người chơi
        gameState.playerCards.push(drawResult.card);
        gameState.deck = drawResult.newDeck;

        // Tính lại điểm
        const scoreData = calculateScore(gameState.playerCards);
        gameState.playerScore = scoreData.score;

        // Kiểm tra người chơi có 21 điểm không - thắng ngay
        if (scoreData.score === BLACKJACK_CONFIG.BLACKJACK_SCORE) {
          // Lật các lá bài của nhà cái
          gameState.dealerCards.forEach(card => {
            card.hidden = false;
          });
          const dealerScoreData = calculateScore(gameState.dealerCards);
          gameState.dealerScore = dealerScoreData.score;

          gameState.state = 'FINISHED';

          // Kiểm tra nhà cái cũng có 21 không - nếu có thì hòa
          if (dealerScoreData.score === BLACKJACK_CONFIG.BLACKJACK_SCORE) {
            const result = await this.#finishGame(userId, 'PUSH');
            cacheRepository.deleteGame(userId);
            return result;
          }

          const result = await this.#finishGame(userId, 'TWENTY_ONE');
          cacheRepository.deleteGame(userId);
          return result;
        }

        // Kiểm tra có quá 21 không
        if (isBust(gameState.playerCards)) {
          // Người chơi quá 21 - nhà cái vẫn cần chơi
          // Nhà cái phải lật bài và rút đến khi >= DEALER_MIN_SCORE
          gameState.state = 'DEALER_TURN';
          const dealerResult = await this.playDealerTurn(userId);
          return dealerResult;
        }

        // Cập nhật trạng thái game
        cacheRepository.setGame(userId, gameState);

        return {
          success: true,
          data: { gameState }
        };
      });
    } catch (error) {
      logger.error('[BlackjackService] Error hitting', error, {
        module: 'BlackjackService',
        function: 'hit',
        userId
      });
      return { success: false, error: 'SYSTEM_ERROR' };
    }
  }

  /**
   * Người chơi giữ bài (kết thúc lượt, nhà cái chơi)
   */
  async stand(userId) {
    try {
      const game = cacheRepository.getGame(userId);
      const validation = validationService.validateGameState(game, 'WAITING_ACTION');
      if (!validation.success) {
        return validation;
      }

      return await cacheRepository.withLock(userId, async () => {
        // Lấy trạng thái game mới nhất
        const gameState = cacheRepository.getGame(userId);
        if (!gameState) {
          return { success: false, error: 'GAME_NOT_FOUND' };
        }

        // Chuyển trạng thái sang lượt nhà cái
        gameState.state = 'DEALER_TURN';

        // Nhà cái chơi
        const dealerResult = await this.playDealerTurn(userId);
        if (!dealerResult.success) {
          return dealerResult;
        }

        return dealerResult;
      });
    } catch (error) {
      logger.error('[BlackjackService] Error standing', error, {
        module: 'BlackjackService',
        function: 'stand',
        userId
      });
      return { success: false, error: 'SYSTEM_ERROR' };
    }
  }

  /**
   * Người chơi nhân đôi cược (nhân đôi tiền cược, rút 1 lá, sau đó tự động giữ bài)
   */
  async doubleDown(userId) {
    try {
      const game = cacheRepository.getGame(userId);
      const validation = validationService.validateGameState(game, 'WAITING_ACTION');
      if (!validation.success) {
        return validation;
      }

      return await cacheRepository.withLock(userId, async () => {
        // Lấy trạng thái game mới nhất
        const gameState = cacheRepository.getGame(userId);
        if (!gameState) {
          return { success: false, error: 'GAME_NOT_FOUND' };
        }

        // Trừ đủ số tiền cược (cho phép âm tiền)
        const removeResult = await userRepository.removeCoins(userId, gameState.betAmount);
        if (!removeResult.success) {
          return { success: false, error: 'DATABASE_ERROR' };
        }

        // Nhân đôi số tiền cược
        gameState.betAmount *= BLACKJACK_CONFIG.PAYOUTS.DOUBLE_DOWN_MULTIPLIER;

        // Rút một lá bài
        const drawResult = drawCard(gameState.deck);
        if (!drawResult.card) {
          return { success: false, error: 'DECK_EMPTY' };
        }

        gameState.playerCards.push(drawResult.card);
        gameState.deck = drawResult.newDeck;

        // Tính lại điểm
        const scoreData = calculateScore(gameState.playerCards);
        gameState.playerScore = scoreData.score;

        // Lưu lại gameState với balance đã cập nhật
        cacheRepository.setGame(userId, gameState);

        // Kiểm tra người chơi có 21 điểm không - thắng ngay
        if (scoreData.score === BLACKJACK_CONFIG.BLACKJACK_SCORE) {
          // Lật các lá bài của nhà cái
          gameState.dealerCards.forEach(card => {
            card.hidden = false;
          });
          const dealerScoreData = calculateScore(gameState.dealerCards);
          gameState.dealerScore = dealerScoreData.score;

          gameState.state = 'FINISHED';

          // Kiểm tra nhà cái cũng có 21 không - nếu có thì hòa
          if (dealerScoreData.score === BLACKJACK_CONFIG.BLACKJACK_SCORE) {
            const result = await this.#finishGame(userId, 'PUSH');
            cacheRepository.deleteGame(userId);
            return result;
          }

          const result = await this.#finishGame(userId, 'TWENTY_ONE');
          cacheRepository.deleteGame(userId);
          return result;
        }

        // Kiểm tra có quá 21 không
        if (isBust(gameState.playerCards)) {
          // Người chơi quá 21 - nhà cái vẫn cần chơi
          // Nhà cái phải lật bài và rút đến khi >= DEALER_MIN_SCORE
          gameState.state = 'DEALER_TURN';
          const dealerResult = await this.playDealerTurn(userId);
          return dealerResult;
        }

        // Tự động giữ bài (nhà cái chơi)
        gameState.state = 'DEALER_TURN';
        const dealerResult = await this.playDealerTurn(userId);
        return dealerResult;
      });
    } catch (error) {
      logger.error('[BlackjackService] Error doubling down', error, {
        module: 'BlackjackService',
        function: 'doubleDown',
        userId
      });
      return { success: false, error: 'SYSTEM_ERROR' };
    }
  }

  /**
   * Nhà cái chơi (tự động rút bài đến khi điểm >= 17)
   */
  async playDealerTurn(userId) {
    try {
      const gameState = cacheRepository.getGame(userId);
      if (!gameState) {
        return { success: false, error: 'GAME_NOT_FOUND' };
      }

      // Lật lá bài ẩn
      gameState.dealerCards.forEach(card => {
        card.hidden = false;
      });

      // Tính điểm ban đầu của nhà cái (tất cả lá bài đã hiển thị)
      let dealerScoreData = calculateScore(gameState.dealerCards);
      gameState.dealerScore = dealerScoreData.score;

      // Nhà cái rút bài đến khi điểm >= DEALER_MIN_SCORE
      while (dealerScoreData.score < BLACKJACK_CONFIG.DEALER_MIN_SCORE) {
        // Rút một lá bài
        const drawResult = drawCard(gameState.deck);
        if (!drawResult.card) {
          // Bộ bài hết - không nên xảy ra, nhưng xử lý nó
          break;
        }

        gameState.dealerCards.push({ ...drawResult.card, hidden: false });
        gameState.deck = drawResult.newDeck;

        // Tính lại điểm
        dealerScoreData = calculateScore(gameState.dealerCards);
        gameState.dealerScore = dealerScoreData.score;
      }

      // Game kết thúc - tính kết quả
      gameState.state = 'FINISHED';
      const result = await this.#finishGame(userId, null);
      cacheRepository.deleteGame(userId);

      return result;
    } catch (error) {
      logger.error('[BlackjackService] Error playing dealer turn', error, {
        module: 'BlackjackService',
        function: 'playDealerTurn',
        userId
      });
      return { success: false, error: 'SYSTEM_ERROR' };
    }
  }

  /**
   * Kết thúc game và tính kết quả
   * @private
   */
  async #finishGame(userId, bustReason) {
    try {
      const gameState = cacheRepository.getGame(userId);
      if (!gameState) {
        return { success: false, error: 'GAME_NOT_FOUND' };
      }

      // Lật tất cả lá bài của nhà cái nếu có lá ẩn
      gameState.dealerCards.forEach(card => {
        card.hidden = false;
      });

      // Tính lại điểm với tất cả lá bài đã hiển thị
      const playerScoreData = calculateScore(gameState.playerCards);
      const dealerScoreData = calculateScore(gameState.dealerCards);

      gameState.playerScore = playerScoreData.score;
      gameState.dealerScore = dealerScoreData.score;

      const playerScore = gameState.playerScore;
      const dealerScore = gameState.dealerScore;
      const betAmount = gameState.betAmount;

      // Tính kết quả theo luật Xì Dách
      let resultType;
      let coinChange = 0;
      let winnings = 0;

      // Xử lý các trường hợp đặc biệt (XI_BAN, XI_LAT, TWENTY_ONE)
      if (bustReason === 'XI_BAN' || bustReason === 'XI_LAT') {
        // Xì Bàn hoặc Xì Lát - thắng ngay với tỷ lệ x2
        resultType = bustReason;
        winnings = betAmount * BLACKJACK_CONFIG.PAYOUTS.SPECIAL_WIN_MULTIPLIER; // Tỷ lệ x2 (betAmount + 2× winnings = 3× betAmount)
        coinChange = betAmount * BLACKJACK_CONFIG.PAYOUTS.SPECIAL_WIN_MULTIPLIER; // Thay đổi ròng (đã trừ betAmount trước đó)
      } else if (bustReason === 'TWENTY_ONE') {
        // Người chơi có 21 điểm - thắng ngay với tỷ lệ x1
        resultType = 'TWENTY_ONE';
        winnings = betAmount * BLACKJACK_CONFIG.PAYOUTS.NORMAL_WIN_MULTIPLIER; // Tỷ lệ 1:1
        coinChange = betAmount * BLACKJACK_CONFIG.PAYOUTS.NORMAL_WIN_MULTIPLIER; // Thay đổi ròng (đã trừ betAmount trước đó)
      } else if (bustReason === 'PUSH') {
        // Hòa - hoàn lại betAmount
        resultType = 'PUSH';
        coinChange = 0; // Hoàn lại betAmount
        winnings = 0;
      } else {
        // Kết thúc game bình thường - áp dụng luật kết quả Xì Dách
        // Luật 1: Cả A và B đều > 21 → HÒA
        if (
          playerScore > BLACKJACK_CONFIG.BLACKJACK_SCORE &&
          dealerScore > BLACKJACK_CONFIG.BLACKJACK_SCORE
        ) {
          resultType = 'PUSH';
          coinChange = 0; // Hoàn lại betAmount
          winnings = 0;
        }
        // Luật 2: A và B bằng điểm → HÒA
        else if (playerScore === dealerScore) {
          resultType = 'PUSH';
          coinChange = 0; // Hoàn lại betAmount
          winnings = 0;
        }
        // Luật 3: A > B → A THẮNG
        else if (playerScore > dealerScore) {
          // Nhưng nếu người chơi quá 21, người chơi thua
          if (playerScore > BLACKJACK_CONFIG.BLACKJACK_SCORE) {
            resultType = 'PLAYER_BUST';
            coinChange = -betAmount;
            winnings = 0;
          } else {
            resultType = 'PLAYER_WIN';
            winnings = betAmount * BLACKJACK_CONFIG.PAYOUTS.NORMAL_WIN_MULTIPLIER; // Tỷ lệ 1:1
            coinChange = betAmount * BLACKJACK_CONFIG.PAYOUTS.NORMAL_WIN_MULTIPLIER;
          }
        }
        // Luật 5: B > A → A THUA
        else if (dealerScore > playerScore) {
          // Nhưng nếu nhà cái quá 21 và người chơi không quá 21, người chơi thắng
          if (
            dealerScore > BLACKJACK_CONFIG.BLACKJACK_SCORE &&
            playerScore <= BLACKJACK_CONFIG.BLACKJACK_SCORE
          ) {
            resultType = 'DEALER_BUST';
            winnings = betAmount * BLACKJACK_CONFIG.PAYOUTS.NORMAL_WIN_MULTIPLIER; // Tỷ lệ 1:1
            coinChange = betAmount * BLACKJACK_CONFIG.PAYOUTS.NORMAL_WIN_MULTIPLIER;
          } else if (playerScore > BLACKJACK_CONFIG.BLACKJACK_SCORE) {
            resultType = 'PLAYER_BUST';
            coinChange = -betAmount;
            winnings = 0;
          } else {
            resultType = 'PLAYER_LOSE';
            coinChange = -betAmount;
            winnings = 0;
          }
        }
        // Fallback
        else {
          resultType = 'PUSH';
          coinChange = 0;
          winnings = 0;
        }
      }

      // Cập nhật số dư coin
      let newBalance;
      if (coinChange > 0) {
        // Người chơi thắng - cộng winnings + hoàn lại betAmount
        // Cho TWO_ACES: betAmount + 2×betAmount = 3×betAmount
        // Cho các trường hợp khác: betAmount + betAmount = 2×betAmount
        const addResult = await userRepository.addCoins(userId, betAmount + winnings);
        if (!addResult.success) {
          return { success: false, error: 'DATABASE_ERROR' };
        }
        newBalance = addResult.newBalance;
      } else if (coinChange === 0) {
        // Hòa - hoàn lại betAmount
        const addResult = await userRepository.addCoins(userId, betAmount);
        if (!addResult.success) {
          return { success: false, error: 'DATABASE_ERROR' };
        }
        newBalance = addResult.newBalance;
      } else {
        // Người chơi thua - đã trừ rồi, query lại để đảm bảo tính chính xác tuyệt đối
        // (có thể có transaction khác xảy ra trong quá trình chơi)
        newBalance = await userRepository.getUserBalance(userId);
      }

      // Log transaction
      const description = this.#formatTransactionDescription(
        betAmount,
        resultType,
        playerScore,
        dealerScore,
        coinChange
      );

      if (coinChange !== 0) {
        if (coinChange > 0) {
          await transactionService.logTransaction({
            toUserId: userId,
            amount: coinChange,
            type: 'blackjack',
            description,
            channelId: gameState.channelId,
            messageId: gameState.messageId
          });
        } else {
          await transactionService.logTransaction({
            fromUserId: userId,
            amount: betAmount,
            type: 'blackjack',
            description,
            channelId: gameState.channelId,
            messageId: gameState.messageId
          });
        }
      }

      logger.info(
        `Blackjack game kết thúc: ${userId} - ${resultType}, coinChange: ${coinChange}, betAmount: ${betAmount}`,
        {
          module: 'BlackjackService',
          function: 'finishGame',
          userId,
          resultType,
          coinChange,
          betAmount,
          playerScore,
          dealerScore
        }
      );

      return {
        success: true,
        data: {
          gameState,
          resultType,
          coinChange,
          winnings,
          newBalance,
          playerScore,
          dealerScore
        }
      };
    } catch (error) {
      logger.error('[BlackjackService] Error finishing game', error, {
        module: 'BlackjackService',
        function: 'finishGame',
        userId
      });
      return { success: false, error: 'SYSTEM_ERROR' };
    }
  }

  /**
   * Định dạng mô tả giao dịch
   * @private
   */
  #formatTransactionDescription(betAmount, resultType, playerScore, dealerScore, coinChange) {
    const resultStr =
      resultType === 'PLAYER_WIN' || resultType === 'DEALER_BUST'
        ? 'Thắng'
        : resultType === 'PLAYER_LOSE' || resultType === 'PLAYER_BUST'
          ? 'Thua'
          : 'Hòa';
    const changeStr = coinChange >= 0 ? `+${coinChange}` : `${coinChange}`;

    return `Blackjack: Cược ${betAmount.toLocaleString('vi-VN')} | ${resultStr} (${playerScore} vs ${dealerScore}) | ${changeStr} ${COIN_CONFIG.EMOJI_MIXX_COIN}`;
  }
}

export const blackjackService = new BlackjackService();
