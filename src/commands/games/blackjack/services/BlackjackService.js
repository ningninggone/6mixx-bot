/**
 * BlackjackService - Core game logic and coin operations
 * Singleton pattern
 *
 * Responsibilities:
 * - Game logic orchestration
 * - Card dealing and game state management
 * - Coin operations
 * - Transaction logging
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
import { GAME_STATES } from '../utils/constants.js';
import { BLACKJACK_CONFIG } from '../utils/config.js';
import { COIN_CONFIG } from '../../../coin/utils/config.js';

class BlackjackService {
  /**
   * Start a new game
   * @param {string} userId - User ID
   * @param {number} betAmount - Bet amount
   * @param {string} messageId - Message ID for updates
   * @param {string} channelId - Channel ID
   * @returns {Promise<{success: boolean, data?: Object, error?: string}>}
   */
  async startGame(userId, betAmount, messageId, channelId) {
    try {
      // Check if user is already playing
      if (cacheRepository.isLocked(userId) || cacheRepository.hasGame(userId)) {
        return { success: false, error: 'ALREADY_PLAYING' };
      }

      // Execute game logic with lock
      return await cacheRepository.withLock(userId, async () => {
        // Get user balance
        const currentBalance = await userRepository.getUserBalance(userId);

        // Validate bet amount
        const betValidation = validationService.validateBetAmount(
          betAmount,
          BLACKJACK_CONFIG.MIN_BET,
          currentBalance
        );
        if (!betValidation.success) {
          return betValidation;
        }

        // Remove bet amount (deduct coins)
        const removeResult = await userRepository.removeCoins(userId, betAmount);
        if (!removeResult.success) {
          return { success: false, error: 'DATABASE_ERROR' };
        }

        // Create and shuffle deck
        let deck = createDeck();

        // Deal initial cards
        // Player: 2 cards
        const playerCard1 = drawCard(deck);
        deck = playerCard1.newDeck;
        const playerCard2 = drawCard(deck);
        deck = playerCard2.newDeck;

        const playerCards = [playerCard1.card, playerCard2.card];

        // Dealer: 2 cards (1 hidden)
        const dealerCard1 = drawCard(deck);
        deck = dealerCard1.newDeck;
        const dealerCard2 = drawCard(deck);
        deck = dealerCard2.newDeck;

        const dealerCards = [
          { ...dealerCard1.card, hidden: false },
          { ...dealerCard2.card, hidden: true }
        ];

        // Calculate scores
        const playerScoreData = calculateScore(playerCards);
        const dealerVisibleCards = dealerCards.filter(c => !c.hidden);
        const dealerScoreData = calculateScore(dealerVisibleCards);

        // Reveal dealer's hidden card to check for tie conditions
        const allDealerCards = dealerCards.map(c => ({ ...c, hidden: false }));
        const dealerScoreDataAll = calculateScore(allDealerCards);

        // Check Xì Bàn (2 Aces) - instant win with 2x payout
        if (isXiBan(playerCards)) {
          const tempGameState = {
            userId,
            betAmount,
            deck,
            playerCards,
            dealerCards: allDealerCards,
            playerScore: playerScoreData.score,
            dealerScore: dealerScoreDataAll.score,
            state: GAME_STATES.FINISHED,
            messageId,
            channelId,
            createdAt: Date.now()
          };
          cacheRepository.setGame(userId, tempGameState);
          const result = await this.#finishGame(userId, 'XI_BAN');
          cacheRepository.deleteGame(userId);
          return result;
        }

        // Check Xì Lát (Ace + 10/J/Q/K = 21 with 2 cards) - instant win with 2x payout
        if (isXiLat(playerCards)) {
          const tempGameState = {
            userId,
            betAmount,
            deck,
            playerCards,
            dealerCards: allDealerCards,
            playerScore: playerScoreData.score,
            dealerScore: dealerScoreDataAll.score,
            state: GAME_STATES.FINISHED,
            messageId,
            channelId,
            createdAt: Date.now()
          };
          cacheRepository.setGame(userId, tempGameState);

          // Check if dealer also has 21 - then it's a tie
          if (dealerScoreDataAll.score === 21) {
            const result = await this.#finishGame(userId, 'PUSH');
            cacheRepository.deleteGame(userId);
            return result;
          }

          const result = await this.#finishGame(userId, 'XI_LAT');
          cacheRepository.deleteGame(userId);
          return result;
        }

        // Check if player has 21 points (any number of cards) - instant win
        if (playerScoreData.score === 21) {
          const tempGameState = {
            userId,
            betAmount,
            deck,
            playerCards,
            dealerCards: allDealerCards,
            playerScore: playerScoreData.score,
            dealerScore: dealerScoreDataAll.score,
            state: GAME_STATES.FINISHED,
            messageId,
            channelId,
            createdAt: Date.now()
          };
          cacheRepository.setGame(userId, tempGameState);

          // Check if dealer also has 21 - then it's a tie
          if (dealerScoreDataAll.score === 21) {
            const result = await this.#finishGame(userId, 'PUSH');
            cacheRepository.deleteGame(userId);
            return result;
          }

          const result = await this.#finishGame(userId, 'TWENTY_ONE');
          cacheRepository.deleteGame(userId);
          return result;
        }

        // Create game state
        const gameState = {
          userId,
          betAmount,
          deck,
          playerCards,
          dealerCards,
          playerScore: playerScoreData.score,
          dealerScore: dealerScoreData.score,
          state: GAME_STATES.WAITING_ACTION,
          messageId,
          channelId,
          createdAt: Date.now()
        };

        // Save game state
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
   * Player hits (draws a card)
   * @param {string} userId - User ID
   * @returns {Promise<{success: boolean, data?: Object, error?: string}>}
   */
  async hit(userId) {
    try {
      const game = cacheRepository.getGame(userId);
      const validation = validationService.validateGameState(game, GAME_STATES.WAITING_ACTION);
      if (!validation.success) {
        return validation;
      }

      return await cacheRepository.withLock(userId, async () => {
        // Get fresh game state
        const gameState = cacheRepository.getGame(userId);
        if (!gameState) {
          return { success: false, error: 'GAME_NOT_FOUND' };
        }

        // Draw a card
        const drawResult = drawCard(gameState.deck);
        if (!drawResult.card) {
          return { success: false, error: 'DECK_EMPTY' };
        }

        // Add card to player
        gameState.playerCards.push(drawResult.card);
        gameState.deck = drawResult.newDeck;

        // Recalculate score
        const scoreData = calculateScore(gameState.playerCards);
        gameState.playerScore = scoreData.score;

        // Check if player has 21 points - instant win
        if (scoreData.score === 21) {
          // Reveal dealer cards
          gameState.dealerCards.forEach(card => {
            card.hidden = false;
          });
          const dealerScoreData = calculateScore(gameState.dealerCards);
          gameState.dealerScore = dealerScoreData.score;

          gameState.state = GAME_STATES.FINISHED;

          // Check if dealer also has 21 - then it's a tie
          if (dealerScoreData.score === 21) {
            const result = await this.#finishGame(userId, 'PUSH');
            cacheRepository.deleteGame(userId);
            return result;
          }

          const result = await this.#finishGame(userId, 'TWENTY_ONE');
          cacheRepository.deleteGame(userId);
          return result;
        }

        // Check if player has Xì Bàn (2 Aces) - instant win with 2x payout
        if (isXiBan(gameState.playerCards)) {
          // Reveal dealer cards
          gameState.dealerCards.forEach(card => {
            card.hidden = false;
          });
          const dealerScoreData = calculateScore(gameState.dealerCards);
          gameState.dealerScore = dealerScoreData.score;

          gameState.state = GAME_STATES.FINISHED;
          const result = await this.#finishGame(userId, 'XI_BAN');
          cacheRepository.deleteGame(userId);
          return result;
        }

        // Check if quá 21
        if (isBust(gameState.playerCards)) {
          // Player quá 21 - dealer still needs to play
          // Dealer must reveal cards and draw until > 15
          gameState.state = GAME_STATES.DEALER_TURN;
          const dealerResult = await this.playDealerTurn(userId);
          return dealerResult;
        }

        // Update game state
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
   * Player stands (ends turn, dealer plays)
   * @param {string} userId - User ID
   * @returns {Promise<{success: boolean, data?: Object, error?: string}>}
   */
  async stand(userId) {
    try {
      const game = cacheRepository.getGame(userId);
      const validation = validationService.validateGameState(game, GAME_STATES.WAITING_ACTION);
      if (!validation.success) {
        return validation;
      }

      return await cacheRepository.withLock(userId, async () => {
        // Get fresh game state
        const gameState = cacheRepository.getGame(userId);
        if (!gameState) {
          return { success: false, error: 'GAME_NOT_FOUND' };
        }

        // Change state to dealer turn
        gameState.state = GAME_STATES.DEALER_TURN;

        // Play dealer turn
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
   * Player doubles down (doubles bet, draws one card, then stands)
   * @param {string} userId - User ID
   * @returns {Promise<{success: boolean, data?: Object, error?: string}>}
   */
  async doubleDown(userId) {
    try {
      const game = cacheRepository.getGame(userId);
      const validation = validationService.validateGameState(game, GAME_STATES.WAITING_ACTION);
      if (!validation.success) {
        return validation;
      }

      return await cacheRepository.withLock(userId, async () => {
        // Get fresh game state
        const gameState = cacheRepository.getGame(userId);
        if (!gameState) {
          return { success: false, error: 'GAME_NOT_FOUND' };
        }

        // Check if player has exactly 2 cards (double down only allowed on first 2 cards)
        if (gameState.playerCards.length !== 2) {
          return { success: false, error: 'INVALID_GAME_STATE' };
        }

        // Get current balance
        const currentBalance = await userRepository.getUserBalance(userId);

        // Validate can double
        const doubleValidation = validationService.validateDoubleDown(
          currentBalance,
          gameState.betAmount
        );
        if (!doubleValidation.success) {
          return doubleValidation;
        }

        // Remove additional bet amount
        const removeResult = await userRepository.removeCoins(userId, gameState.betAmount);
        if (!removeResult.success) {
          return { success: false, error: 'DATABASE_ERROR' };
        }

        // Double the bet amount
        gameState.betAmount *= 2;

        // Draw one card
        const drawResult = drawCard(gameState.deck);
        if (!drawResult.card) {
          return { success: false, error: 'DECK_EMPTY' };
        }

        gameState.playerCards.push(drawResult.card);
        gameState.deck = drawResult.newDeck;

        // Recalculate score
        const scoreData = calculateScore(gameState.playerCards);
        gameState.playerScore = scoreData.score;

        // Check if player has 21 points - instant win
        if (scoreData.score === 21) {
          // Reveal dealer cards
          gameState.dealerCards.forEach(card => {
            card.hidden = false;
          });
          const dealerScoreData = calculateScore(gameState.dealerCards);
          gameState.dealerScore = dealerScoreData.score;

          gameState.state = GAME_STATES.FINISHED;

          // Check if dealer also has 21 - then it's a tie
          if (dealerScoreData.score === 21) {
            const result = await this.#finishGame(userId, 'PUSH');
            cacheRepository.deleteGame(userId);
            return result;
          }

          const result = await this.#finishGame(userId, 'TWENTY_ONE');
          cacheRepository.deleteGame(userId);
          return result;
        }

        // Check if player has Xì Bàn (2 Aces) - instant win with 2x payout
        if (isXiBan(gameState.playerCards)) {
          // Reveal dealer cards
          gameState.dealerCards.forEach(card => {
            card.hidden = false;
          });
          const dealerScoreData = calculateScore(gameState.dealerCards);
          gameState.dealerScore = dealerScoreData.score;

          gameState.state = GAME_STATES.FINISHED;
          const result = await this.#finishGame(userId, 'XI_BAN');
          cacheRepository.deleteGame(userId);
          return result;
        }

        // Check if quá 21
        if (isBust(gameState.playerCards)) {
          // Player quá 21 - dealer still needs to play
          // Dealer must reveal cards and draw until > 15
          gameState.state = GAME_STATES.DEALER_TURN;
          const dealerResult = await this.playDealerTurn(userId);
          return dealerResult;
        }

        // Automatically stand (dealer plays)
        gameState.state = GAME_STATES.DEALER_TURN;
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
   * Play dealer turn (automatically draws until score >= 15)
   * @param {string} userId - User ID
   * @returns {Promise<{success: boolean, data?: Object, error?: string}>}
   */
  async playDealerTurn(userId) {
    try {
      const gameState = cacheRepository.getGame(userId);
      if (!gameState) {
        return { success: false, error: 'GAME_NOT_FOUND' };
      }

      // Reveal hidden card
      gameState.dealerCards.forEach(card => {
        card.hidden = false;
      });

      // Calculate initial dealer score (all cards now visible)
      let dealerScoreData = calculateScore(gameState.dealerCards);
      gameState.dealerScore = dealerScoreData.score;

      // Dealer draws until score > 15 (i.e., >= 16)
      while (dealerScoreData.score <= 15) {
        // Draw a card
        const drawResult = drawCard(gameState.deck);
        if (!drawResult.card) {
          // Deck empty - shouldn't happen, but handle it
          break;
        }

        gameState.dealerCards.push({ ...drawResult.card, hidden: false });
        gameState.deck = drawResult.newDeck;

        // Recalculate score
        dealerScoreData = calculateScore(gameState.dealerCards);
        gameState.dealerScore = dealerScoreData.score;
      }

      // Game finished - calculate result
      gameState.state = GAME_STATES.FINISHED;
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
   * Finish game and calculate result
   * @param {string} userId - User ID
   * @param {string|null} bustReason - Reason for bust ('PLAYER_BUST' or null)
   * @returns {Promise<{success: boolean, data?: Object, error?: string}>}
   * @private
   */
  async #finishGame(userId, bustReason) {
    try {
      const gameState = cacheRepository.getGame(userId);
      if (!gameState) {
        return { success: false, error: 'GAME_NOT_FOUND' };
      }

      // Reveal all dealer cards if any are hidden
      gameState.dealerCards.forEach(card => {
        card.hidden = false;
      });

      // Recalculate scores with all cards visible
      const playerScoreData = calculateScore(gameState.playerCards);
      const dealerScoreData = calculateScore(gameState.dealerCards);

      gameState.playerScore = playerScoreData.score;
      gameState.dealerScore = dealerScoreData.score;

      const playerScore = gameState.playerScore;
      const dealerScore = gameState.dealerScore;
      const betAmount = gameState.betAmount;

      // Calculate result according to Xì Dách rules
      let resultType;
      let coinChange = 0;
      let winnings = 0;

      // Handle special cases (XI_BAN, XI_LAT, TWENTY_ONE)
      if (bustReason === 'XI_BAN' || bustReason === 'XI_LAT') {
        // Xì Bàn or Xì Lát - instant win with 2x payout
        resultType = bustReason;
        winnings = betAmount * 2; // 2x payout (betAmount + 2× winnings = 3× betAmount)
        coinChange = betAmount * 2; // Net change (already deducted betAmount)
      } else if (bustReason === 'TWENTY_ONE') {
        // Player has 21 points - instant win with 1x payout
        resultType = 'TWENTY_ONE';
        winnings = betAmount; // 1:1 payout
        coinChange = betAmount; // Net change (already deducted betAmount)
      } else if (bustReason === 'PUSH') {
        // Push (tie) - refund betAmount
        resultType = 'PUSH';
        coinChange = 0; // Refund betAmount
        winnings = 0;
      } else {
        // Normal game end - apply Xì Dách result rules
        // Rule 1: Cả A và B đều > 21 → HÒA
        if (playerScore > 21 && dealerScore > 21) {
          resultType = 'PUSH';
          coinChange = 0; // Refund betAmount
          winnings = 0;
        }
        // Rule 2: A và B bằng điểm → HÒA
        else if (playerScore === dealerScore) {
          resultType = 'PUSH';
          coinChange = 0; // Refund betAmount
          winnings = 0;
        }
        // Rule 3: A <= 15 và B > 21 → HÒA
        else if (playerScore <= 15 && dealerScore > 21) {
          resultType = 'PUSH';
          coinChange = 0; // Refund betAmount
          winnings = 0;
        }
        // Rule 4: A > B → A THẮNG
        else if (playerScore > dealerScore) {
          // But if player bust, player loses
          if (playerScore > 21) {
            resultType = 'PLAYER_BUST';
            coinChange = -betAmount;
            winnings = 0;
          } else {
            resultType = 'PLAYER_WIN';
            winnings = betAmount; // 1:1 payout
            coinChange = betAmount;
          }
        }
        // Rule 5: B > A → A THUA
        else if (dealerScore > playerScore) {
          // But if dealer bust and player didn't bust, player wins
          if (dealerScore > 21 && playerScore <= 21) {
            resultType = 'DEALER_BUST';
            winnings = betAmount; // 1:1 payout
            coinChange = betAmount;
          } else if (playerScore > 21) {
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

      // Update coin balance
      let newBalance;
      if (coinChange > 0) {
        // Player wins - add winnings + refund betAmount
        // For TWO_ACES: betAmount + 2×betAmount = 3×betAmount
        // For others: betAmount + betAmount = 2×betAmount
        const addResult = await userRepository.addCoins(userId, betAmount + winnings);
        if (!addResult.success) {
          return { success: false, error: 'DATABASE_ERROR' };
        }
        newBalance = addResult.newBalance;
      } else if (coinChange === 0) {
        // Push - refund betAmount
        const addResult = await userRepository.addCoins(userId, betAmount);
        if (!addResult.success) {
          return { success: false, error: 'DATABASE_ERROR' };
        }
        newBalance = addResult.newBalance;
      } else {
        // Player loses - already deducted, just get balance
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

      logger.info(`Blackjack game kết thúc: ${userId} - ${resultType}, coinChange: ${coinChange}, betAmount: ${betAmount}`, {
        module: 'BlackjackService',
        function: 'finishGame',
        userId,
        resultType,
        coinChange,
        betAmount,
        playerScore,
        dealerScore
      });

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
   * Format transaction description
   * @param {number} betAmount - Bet amount
   * @param {string} resultType - Result type
   * @param {number} playerScore - Player score
   * @param {number} dealerScore - Dealer score
   * @param {number} coinChange - Coin change
   * @returns {string}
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
