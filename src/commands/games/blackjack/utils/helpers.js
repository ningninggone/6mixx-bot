/**
 * Các hàm helper cho game Blackjack
 */
import { DECK_KEYS, getCard } from './constants.js';
import { BLACKJACK_CONFIG } from './config.js';

/**
 * Xáo trộn bộ bài sử dụng thuật toán Fisher-Yates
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
 * Tạo bộ bài mới đã xáo trộn
 */
export function createDeck() {
  return shuffleDeck(DECK_KEYS);
}

/**
 * Tính điểm từ các lá bài, xử lý Át theo luật Xì Dách
 *
 * Luật:
 * - Át + 1 lá → Át = 11
 * - Át + 2 lá số/hình → Át = 10 hoặc 1 (nếu > 21 thì = 1)
 * - Từ 3 cây trở lên có 2 Át → Át luôn = 1
 * - Át + 3 lá số → Át = 1
 */
export function calculateScore(cards) {
  if (!cards || cards.length === 0) {
    return { score: 0, isSoft: false };
  }

  // Tách Át và các lá không phải Át
  const aces = [];
  const nonAces = [];

  for (const card of cards) {
    if (card.value === BLACKJACK_CONFIG.ACE_HIGH_VALUE) {
      aces.push(card);
    } else {
      nonAces.push(card);
    }
  }

  // Tính điểm cơ bản từ các lá không phải Át
  let baseScore = 0;
  for (const card of nonAces) {
    baseScore += card.value;
  }

  const aceCount = aces.length;
  const totalCards = cards.length;

  // Áp dụng luật Át Xì Dách
  if (aceCount === 0) {
    return { score: baseScore, isSoft: false };
  }

  if (totalCards === 2 && aceCount === 1) {
    // Át + 1 lá → Át = 11
    const score = baseScore + BLACKJACK_CONFIG.ACE_HIGH_VALUE;
    return { score, isSoft: true };
  }

  if (totalCards === 3 && aceCount === 1) {
    // Át + 2 lá → Át = 10 hoặc 1 (nếu > 21 thì = 1)
    // Thử Át = 11 trước
    const scoreWith11 = baseScore + BLACKJACK_CONFIG.ACE_HIGH_VALUE;
    if (scoreWith11 <= BLACKJACK_CONFIG.BLACKJACK_SCORE) {
      return { score: scoreWith11, isSoft: true };
    }
    // Nếu > 21, Át = 1
    return { score: baseScore + BLACKJACK_CONFIG.ACE_LOW_VALUE, isSoft: false };
  }

  if (totalCards >= 3 && aceCount >= 2) {
    // Từ 3 cây trở lên có 2 Át → Át luôn = 1
    const score = baseScore + aceCount * BLACKJACK_CONFIG.ACE_LOW_VALUE;
    return { score, isSoft: false };
  }

  if (totalCards >= 4 && aceCount === 1) {
    // Át + 3 lá số → Át = 1
    const score = baseScore + BLACKJACK_CONFIG.ACE_LOW_VALUE;
    return { score, isSoft: false };
  }

  // Trường hợp tổng quát: Cố gắng tối đa điểm mà không quá 21
  // Bắt đầu với tất cả Át = 11
  let score = baseScore + aceCount * BLACKJACK_CONFIG.ACE_HIGH_VALUE;
  let usedAces = aceCount;

  // Nếu quá 21, chuyển Át thành 1 từng cái một
  while (score > BLACKJACK_CONFIG.BLACKJACK_SCORE && usedAces > 0) {
    score -= BLACKJACK_CONFIG.ACE_HIGH_VALUE - BLACKJACK_CONFIG.ACE_LOW_VALUE; // Chuyển một Át từ 11 thành 1
    usedAces--;
  }

  const isSoft = usedAces > 0 && score <= BLACKJACK_CONFIG.BLACKJACK_SCORE;
  return { score, isSoft };
}

/**
 * Kiểm tra có Blackjack không (21 điểm với đúng 2 lá)
 */
export function isBlackjack(cards) {
  if (!cards || cards.length !== BLACKJACK_CONFIG.INITIAL_CARDS) return false;
  const { score } = calculateScore(cards);
  return score === BLACKJACK_CONFIG.BLACKJACK_SCORE;
}

/**
 * Kiểm tra có đúng 2 Át không (Xì Bàn)
 */
export function isTwoAces(cards) {
  if (!cards || cards.length !== BLACKJACK_CONFIG.INITIAL_CARDS) return false;
  return (
    cards[0].value === BLACKJACK_CONFIG.ACE_HIGH_VALUE &&
    cards[1].value === BLACKJACK_CONFIG.ACE_HIGH_VALUE
  );
}

/**
 * Kiểm tra có Xì Bàn không (2 Át) - alias cho isTwoAces
 */
export function isXiBan(cards) {
  return isTwoAces(cards);
}

/**
 * Kiểm tra có Xì Lát không (Át + 10/J/Q/K = 21 với đúng 2 lá)
 */
export function isXiLat(cards) {
  if (!cards || cards.length !== BLACKJACK_CONFIG.INITIAL_CARDS) return false;

  // Kiểm tra một lá là Át và lá kia là 10/J/Q/K (value = 10)
  const hasAce =
    cards[0].value === BLACKJACK_CONFIG.ACE_HIGH_VALUE ||
    cards[1].value === BLACKJACK_CONFIG.ACE_HIGH_VALUE;
  const hasTen =
    cards[0].value === BLACKJACK_CONFIG.FACE_CARD_VALUE ||
    cards[1].value === BLACKJACK_CONFIG.FACE_CARD_VALUE;

  if (!hasAce || !hasTen) return false;

  // Xác minh điểm chính xác là 21
  const { score } = calculateScore(cards);
  return score === BLACKJACK_CONFIG.BLACKJACK_SCORE;
}

/**
 * Kiểm tra có quá 21 không
 */
export function isBust(cards) {
  const { score } = calculateScore(cards);
  return score > BLACKJACK_CONFIG.BLACKJACK_SCORE;
}

/**
 * Format một hàng cards theo chiều dọc (mỗi lá bài một dòng)
 */
export function formatCardRow(cards) {
  if (!cards || cards.length === 0) return 'Không có bài';
  return cards.map(card => `${card.emoji} **${card.name}**`).join('\n');
}

/**
 * Format cards của nhà cái (có thể có lá ẩn)
 */
export function formatDealerCards(cards, hideLast = false) {
  if (!cards || cards.length === 0) return 'Không có bài';

  if (hideLast && cards.length > 0) {
    const visible = cards.slice(0, -1);
    const visibleCards = visible.map(card => `${card.emoji} **${card.name}**`).join('\n');
    return `${visibleCards}\n<:la_an:1440655606133428234> **Ẩn**`;
  }

  return formatCardRow(cards);
}

/**
 * Format cards của người chơi
 */
export function formatPlayerCards(cards) {
  if (!cards || cards.length === 0) return 'Không có bài';
  return formatCardRow(cards);
}

/**
 * Format các lá bài để hiển thị (backward compatible)
 */
export function formatCards(cards, hideLast = false) {
  if (!cards || cards.length === 0) return 'Không có bài';

  if (hideLast && cards.length > 0) {
    return formatDealerCards(cards, true);
  }

  return formatCardRow(cards);
}

/**
 * Rút một lá bài từ bộ bài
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
 */
export function formatCoinAmount(amount, emoji) {
  const sign = amount >= 0 ? '+' : '';
  return `${sign}${amount.toLocaleString('vi-VN')} ${emoji}`;
}
