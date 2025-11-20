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
 * - Át + 2 lá trở lên (3 lá trở lên) → Át chỉ có thể = 10 hoặc 1 (không thể = 11)
 * - Từ 3 cây trở lên có 2 Át → Át luôn = 1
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
    // Át + 2 lá trở lên → Át chỉ có thể = 10 hoặc 1 (không thể = 11)
    // Thử Át = 10 trước
    const scoreWith10 = baseScore + 10;
    if (scoreWith10 <= BLACKJACK_CONFIG.BLACKJACK_SCORE) {
      return { score: scoreWith10, isSoft: false };
    }

    // Nếu > 21 với 10, Át = 1
    return { score: baseScore + BLACKJACK_CONFIG.ACE_LOW_VALUE, isSoft: false };
  }

  if (totalCards >= 3 && aceCount >= 2) {
    // Từ 3 cây trở lên có 2 Át → Át luôn = 1
    const score = baseScore + aceCount * BLACKJACK_CONFIG.ACE_LOW_VALUE;
    return { score, isSoft: false };
  }

  if (totalCards >= 4 && aceCount === 1) {
    // Át + 3 lá số trở lên → Át chỉ có thể = 10 hoặc 1 (không thể = 11)
    // Thử Át = 10 trước
    const scoreWith10 = baseScore + 10;
    if (scoreWith10 <= BLACKJACK_CONFIG.BLACKJACK_SCORE) {
      return { score: scoreWith10, isSoft: false };
    }

    // Nếu > 21 với 10, Át = 1
    return { score: baseScore + BLACKJACK_CONFIG.ACE_LOW_VALUE, isSoft: false };
  }

  // Trường hợp tổng quát: Cố gắng tối đa điểm mà không quá 21
  // Với nhiều Át và tổng số lá >= 3, mỗi Át chỉ có thể là 10 hoặc 1 (không thể = 11)
  // Logic: Thử từng giá trị từ cao xuống thấp để tìm điểm cao nhất <= 21

  // Hàm đệ quy để thử tất cả các tổ hợp giá trị Át
  function findBestScore(remainingAces, currentScore, hasSoftAce, totalCardsSoFar) {
    if (remainingAces === 0) {
      // Đã xử lý hết tất cả Át
      if (currentScore <= BLACKJACK_CONFIG.BLACKJACK_SCORE) {
        return { score: currentScore, isSoft: hasSoftAce };
      }
      return null; // Vượt quá 21
    }

    // Xác định giá trị Át có thể dùng
    // Nếu tổng số lá (bao gồm Át còn lại) >= 3, Át chỉ có thể = 10 hoặc 1
    // Nếu tổng số lá = 2, Át có thể = 11, 10, hoặc 1
    let aceValues;
    if (totalCardsSoFar + remainingAces >= 3) {
      // 3 lá trở lên → Át chỉ có thể = 10 hoặc 1
      aceValues = [
        { value: 10, isSoft: false },
        { value: BLACKJACK_CONFIG.ACE_LOW_VALUE, isSoft: false }
      ];
    } else {
      // 2 lá → Át có thể = 11, 10, hoặc 1
      aceValues = [
        { value: BLACKJACK_CONFIG.ACE_HIGH_VALUE, isSoft: true },
        { value: 10, isSoft: false },
        { value: BLACKJACK_CONFIG.ACE_LOW_VALUE, isSoft: false }
      ];
    }

    let bestResult = null;

    for (const aceValue of aceValues) {
      const newScore = currentScore + aceValue.value;
      const newHasSoftAce = hasSoftAce || aceValue.isSoft;

      // Nếu điểm đã vượt quá 21, không cần thử giá trị này
      if (newScore > BLACKJACK_CONFIG.BLACKJACK_SCORE) {
        continue;
      }

      // Thử tiếp với Át còn lại
      const result = findBestScore(remainingAces - 1, newScore, newHasSoftAce, totalCardsSoFar + 1);

      // Chọn kết quả tốt nhất (điểm cao nhất)
      if (result && (!bestResult || result.score > bestResult.score)) {
        bestResult = result;
      }
    }

    return bestResult;
  }

  const result = findBestScore(aceCount, baseScore, false, totalCards - aceCount);

  // Nếu không tìm được tổ hợp nào <= 21, dùng giá trị thấp nhất (tất cả Át = 1)
  if (!result) {
    return {
      score: baseScore + aceCount * BLACKJACK_CONFIG.ACE_LOW_VALUE,
      isSoft: false
    };
  }

  return result;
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
