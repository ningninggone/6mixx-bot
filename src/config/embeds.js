/**
 * Embed Colors Configuration
 * Centralized embed colors for consistent theming across the bot
 * Note: Werewolf game has additional role-specific colors in werewolf config
 */

export const EMBED_COLORS = {
  // General colors
  SUCCESS: '#00FF99',
  ERROR: '#FF0000',
  WARNING: '#FFD700',
  INFO: '#00D9FF',
  GAME_END: '#FFD700',
};

// Werewolf-specific colors (also available in werewolf config)
export const WEREWOLF_EMBED_COLORS = {
  PRIMARY: '#9B59B6', // Purple
  SUCCESS: '#00FF99', // Green
  ERROR: '#FF0000', // Red
  WARNING: '#FFD700', // Gold
  INFO: '#00BFFF', // Blue
  DARK: '#000033', // Dark blue for night
  WOLF: '#8B0000', // Dark red for wolves
  CURSE: '#1C1C1C', // Dark gray for curse
  GUARD: '#3498DB', // Light blue for guard
  SEER: '#9B59B6', // Purple for seer
  WITCH: '#E91E63', // Pink for witch
  HUNTER: '#8B4513', // Brown for hunter
  SLEEP_WOLF: '#4B0082', // Indigo for sleep wolf
  NEUTRAL: '#808080', // Gray for neutral/unknown
  ORANGE: '#FFA500', // Orange for warnings
  FIRE: '#FF4500', // Red-orange for fire
  PURPLE_DARK: '#800080', // Dark purple
};

