/**
 * Blackjack Constants
 * Card deck and game state constants
 */

import { playingCard } from '../../../../database/data/playing-card.js';

// ============================================
// DECK CONSTANTS
// ============================================

/**
 * Array of all 52 card keys from playingCard
 */
export const DECK_KEYS = Object.keys(playingCard);

/**
 * Get card object from key
 * @param {string} key - Card key (e.g., 'a_tep', 'k_bich')
 * @returns {Object|null} Card object with emoji, value, name
 */
export function getCard(key) {
  return playingCard[key] || null;
}

/**
 * Get all cards as array
 * @returns {Array<{key: string, emoji: string, value: number, name: string}>}
 */
export function getAllCards() {
  return DECK_KEYS.map(key => ({
    key,
    ...playingCard[key]
  }));
}

// ============================================
// GAME STATES
// ============================================

export const GAME_STATES = {
  WAITING_ACTION: 'WAITING_ACTION',
  DEALER_TURN: 'DEALER_TURN',
  FINISHED: 'FINISHED'
};

// ============================================
// CARD VALUES
// ============================================

/**
 * Ace can be 1 or 11
 * Other cards use their value from playingCard
 */
export const ACE_LOW_VALUE = 1;
export const ACE_HIGH_VALUE = 11;

