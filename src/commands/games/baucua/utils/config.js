/**
 * Baucua Configuration
 * Chỉ chứa các giá trị số và thời gian có thể thay đổi
 */

export const BAUCUA_CONFIG = {
  // Minimum bet amount
  MIN_BET: 1000,
  // Delay between rolling faces (ms)
  ROLLING_DELAY_MS: 1500,
  // Confirmation timeout (ms)
  CONFIRMATION_TIMEOUT: 30000, // 30 seconds

  // Game rules (số)
  NUM_FACES_TO_ROLL: 3, // Số mặt quay trong mỗi ván
  MIN_ARGS_REQUIRED: 2, // Số args tối thiểu (face + amount)
  MAX_INTERACTIONS: 1 // Số interaction tối đa collector nhận
};
