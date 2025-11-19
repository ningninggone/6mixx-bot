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
