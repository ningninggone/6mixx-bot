/**
 * Blackjack Utility Helpers
 * All pure functions, formatting, and utility logic
 */

import { DECK_KEYS, getCard, ACE_HIGH_VALUE, ACE_LOW_VALUE } from './constants.js';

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
 * Calculate score from cards, handling Ace as 1 or 11 according to Xì Dách rules
 * Rules:
 * - Át + 1 lá → Át = 11
 * - Át + 2 lá số/hình → Át = 10 hoặc 1 (nếu > 21 thì = 1)
 * - Từ 3 cây trở lên có 2 Át → Át luôn = 1
 * - Át + 3 lá số → Át = 1
 * @param {Array<{key: string, value: number}>} cards - Array of card objects
 * @returns {{score: number, isSoft: boolean}} Score and whether it's a soft hand (has Ace = 11)
 */
export function calculateScore(cards) {
  if (!cards || cards.length === 0) {
    return { score: 0, isSoft: false };
  }

  // Separate Aces and non-Aces
  const aces = [];
  const nonAces = [];

  for (const card of cards) {
    if (card.value === ACE_HIGH_VALUE) {
      aces.push(card);
    } else {
      nonAces.push(card);
    }
  }

  // Calculate base score from non-Aces
  let baseScore = 0;
  for (const card of nonAces) {
    baseScore += card.value;
  }

  const aceCount = aces.length;
  const totalCards = cards.length;

  // Apply Xì Dách Ace rules
  if (aceCount === 0) {
    // No Aces
    return { score: baseScore, isSoft: false };
  }

  if (totalCards === 2 && aceCount === 1) {
    // Át + 1 lá → Át = 11
    const score = baseScore + ACE_HIGH_VALUE;
    return { score, isSoft: true };
  }

  if (totalCards === 3 && aceCount === 1) {
    // Át + 2 lá → Át = 10 hoặc 1 (nếu > 21 thì = 1)
    // Try Át = 11 first
    const scoreWith11 = baseScore + ACE_HIGH_VALUE;
    if (scoreWith11 <= 21) {
      return { score: scoreWith11, isSoft: true };
    }
    // If > 21, Át = 1
    return { score: baseScore + ACE_LOW_VALUE, isSoft: false };
  }

  if (totalCards >= 3 && aceCount >= 2) {
    // Từ 3 cây trở lên có 2 Át → Át luôn = 1
    const score = baseScore + aceCount * ACE_LOW_VALUE;
    return { score, isSoft: false };
  }

  if (totalCards >= 4 && aceCount === 1) {
    // Át + 3 lá số → Át = 1
    const score = baseScore + ACE_LOW_VALUE;
    return { score, isSoft: false };
  }

  // General case: Try to maximize score without busting
  // Start with all Aces as 11
  let score = baseScore + aceCount * ACE_HIGH_VALUE;
  let usedAces = aceCount;

  // If bust, convert Aces to 1 one by one
  while (score > 21 && usedAces > 0) {
    score -= ACE_HIGH_VALUE - ACE_LOW_VALUE; // Convert one Ace from 11 to 1
    usedAces--;
  }

  const isSoft = usedAces > 0 && score <= 21;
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
 * Check if hand has exactly 2 Aces (Xì Bàn)
 * @param {Array<{key: string, value: number}>} cards - Array of card objects
 * @returns {boolean}
 */
export function isTwoAces(cards) {
  if (!cards || cards.length !== 2) return false;
  return cards[0].value === ACE_HIGH_VALUE && cards[1].value === ACE_HIGH_VALUE;
}

/**
 * Check if hand is Xì Bàn (2 Aces) - alias for isTwoAces
 * @param {Array<{key: string, value: number}>} cards - Array of card objects
 * @returns {boolean}
 */
export function isXiBan(cards) {
  return isTwoAces(cards);
}

/**
 * Check if hand is Xì Lát (Ace + 10/J/Q/K = 21 with exactly 2 cards)
 * @param {Array<{key: string, value: number}>} cards - Array of card objects
 * @returns {boolean}
 */
export function isXiLat(cards) {
  if (!cards || cards.length !== 2) return false;

  // Check if one card is Ace and the other is 10/J/Q/K (value = 10)
  const hasAce = cards[0].value === ACE_HIGH_VALUE || cards[1].value === ACE_HIGH_VALUE;
  const hasTen = cards[0].value === 10 || cards[1].value === 10;

  if (!hasAce || !hasTen) return false;

  // Verify score is exactly 21
  const { score } = calculateScore(cards);
  return score === 21;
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

/**
 * Format số coin với emoji (có dấu + hoặc -)
 * @param {number} amount - Số coin
 * @param {string} emoji - Emoji coin
 * @returns {string}
 */
export function formatCoinAmount(amount, emoji) {
  const sign = amount >= 0 ? '+' : '';
  return `${sign}${amount.toLocaleString('vi-VN')} ${emoji}`;
}
