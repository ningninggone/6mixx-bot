/**
 * Các hằng số cho game Blackjack
 */
import { playingCard } from '../../../../database/data/playing-card.js';

// ============================================
// HẰNG SỐ BỘ BÀI
// ============================================

/**
 * Mảng chứa tất cả 52 key lá bài từ playingCard
 */
export const DECK_KEYS = Object.keys(playingCard);

/**
 * Lấy object lá bài từ key
 */
export function getCard(key) {
  return playingCard[key] || null;
}

/**
 * Lấy tất cả các lá bài dưới dạng array
 */
export function getAllCards() {
  return DECK_KEYS.map(key => ({
    key,
    ...playingCard[key]
  }));
}

// ============================================
// TRẠNG THÁI GAME
// ============================================

export const GAME_STATES = {
  WAITING_ACTION: 'WAITING_ACTION',
  DEALER_TURN: 'DEALER_TURN',
  FINISHED: 'FINISHED'
};

// ============================================
// GIÁ TRỊ LÁ BÀI
// ============================================

/**
 * Át có thể là 1 hoặc 11
 * Các lá bài khác sử dụng giá trị từ playingCard
 */
export const ACE_LOW_VALUE = 1;
export const ACE_HIGH_VALUE = 11;
