/**
 * Blackjack Utility Helpers
 * All pure functions, formatting, and utility logic
 */

import { DECK_KEYS, getCard, ACE_HIGH_VALUE } from './constants.js';

/**
 * Shuffle array using Fisher-Yates algorithm
 * @param {Array} array - Array to shuffle
 * @returns {Array} Shuffled array (new array)
 */
export function shuffleDeck(deck) {
  const shuffled = [...deck];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

/**
 * Create a new shuffled deck
 * @returns {Array<string>} Array of card keys
 */
export function createDeck() {
  return shuffleDeck(DECK_KEYS);
}

/**
 * Calculate score from cards, handling Ace as 1 or 11
 * @param {Array<{key: string, value: number}>} cards - Array of card objects
 * @returns {{score: number, isSoft: boolean}} Score and whether it's a soft hand (has Ace = 11)
 */
export function calculateScore(cards) {
  if (!cards || cards.length === 0) {
    return { score: 0, isSoft: false };
  }

  let score = 0;
  let aceCount = 0;

  // Count all cards, treating ALL Aces as 11
  // No conversion logic - all Aces stay as 11
  for (const card of cards) {
    if (card.value === ACE_HIGH_VALUE) {
      // Ace - always 11
      aceCount++;
      score += ACE_HIGH_VALUE;
    } else {
      score += card.value;
    }
  }

  // isSoft: has at least one Ace and score <= 21
  const isSoft = aceCount > 0 && score <= 21;

  return { score, isSoft };
}

/**
 * Check if hand is Blackjack (21 with exactly 2 cards)
 * @param {Array<{key: string, value: number}>} cards - Array of card objects
 * @returns {boolean}
 */
export function isBlackjack(cards) {
  if (!cards || cards.length !== 2) return false;
  const { score } = calculateScore(cards);
  return score === 21;
}

/**
 * Check if hand has exactly 2 Aces
 * @param {Array<{key: string, value: number}>} cards - Array of card objects
 * @returns {boolean}
 */
export function isTwoAces(cards) {
  if (!cards || cards.length !== 2) return false;
  return cards[0].value === ACE_HIGH_VALUE && cards[1].value === ACE_HIGH_VALUE;
}

/**
 * Check if hand is quá 21 (score > 21)
 * @param {Array<{key: string, value: number}>} cards - Array of card objects
 * @returns {boolean}
 */
export function isBust(cards) {
  const { score } = calculateScore(cards);
  return score > 21;
}

/**
 * Format cards for display
 * @param {Array<{key: string, emoji: string, name: string}>} cards - Array of card objects
 * @param {boolean} hideLast - Whether to hide the last card
 * @returns {string} Formatted card string
 */
export function formatCards(cards, hideLast = false) {
  if (!cards || cards.length === 0) return 'Không có bài';

  if (hideLast && cards.length > 0) {
    const visible = cards.slice(0, -1);
    return visible.map(card => `${card.emoji} **${card.name}**`).join(', ') + `, 🂠 **Ẩn**`;
  }

  return cards.map(card => `${card.emoji} **${card.name}**`).join(', ');
}

/**
 * Format score for display
 * @param {number} score - Score value
 * @param {boolean} isSoft - Whether it's a soft hand
 * @returns {string} Formatted score string
 */
export function formatScore(score, isSoft = false) {
  if (isSoft) {
    return `${score} (Soft)`;
  }
  return `${score}`;
}

/**
 * Draw a card from deck
 * @param {Array<string>} deck - Deck array
 * @returns {{card: Object|null, newDeck: Array<string>}} Card object and new deck
 */
export function drawCard(deck) {
  if (!deck || deck.length === 0) {
    return { card: null, newDeck: [] };
  }

  const cardKey = deck[0];
  const newDeck = deck.slice(1);
  const card = getCard(cardKey);

  if (!card) {
    return { card: null, newDeck };
  }

  return {
    card: {
      key: cardKey,
      ...card
    },
    newDeck
  };
}
