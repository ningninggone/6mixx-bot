// Werewolf Game Configuration
// All important config values used throughout the werewolf game system

export const WEREWOLF_CONFIG = {
  // Player limits
  MIN_PLAYERS: 5,
  MAX_PLAYERS: 20,

  // Default game settings (in seconds)
  DEFAULT_SETTINGS: {
    discussionTime: 100, // Thảo luận ban ngày
    votingTime: 30, // Vote treo cổ
    nightActionTime: 20, // Vote các role ban đêm
    wolvesDiscussionTime: 60, // Sói thảo luận
  },

  // Action timing (in milliseconds)
  TIMING: {
    // Delays between night actions
    ACTION_DELAY: 1000, // 1 second delay between actions

    // Dead role simulation - delay to hide that role died
    DEAD_ROLE_DELAY: 10000, // 10 seconds

    // Game transitions
    START_GAME_DELAY: 2000, // Delay before starting night after lobby
    PHASE_TRANSITION_DELAY: 3000, // Delay between phases

    // Error message auto-delete
    ERROR_MESSAGE_TIMEOUT: 5000, // 5 seconds
    SETUP_ERROR_TIMEOUT: 10000, // 10 seconds

    // Discussion countdown warnings
    DISCUSSION_WARNING_30S: 30, // Warn at 30s remaining
    DISCUSSION_WARNING_10S: 10, // Warn at 10s remaining

    // Check intervals
    STATUS_CHECK_INTERVAL: 1000, // Check every 1 second for countdown
  },

  // Role IDs
  ROLES: {
    VILLAGER: 'villager',
    GUARD: 'guard',
    SEER: 'seer',
    WEREWOLF: 'werewolf',
    SLEEP_WOLF: 'sleep_wolf',
    CURSE_WOLF: 'curse_wolf',
    WITCH: 'witch',
    HUNTER: 'hunter',
    MAYOR: 'mayor',
  },

  // Game phases
  PHASES: {
    LOBBY: 'lobby',
    NIGHT: 'night',
    DAY: 'day',
    VOTING: 'voting',
    ENDED: 'ended',
  },

  // Game statuses
  STATUSES: {
    WAITING: 'waiting',
    STARTING: 'starting',
    NIGHT: 'night',
    DAY: 'day',
    VOTING: 'voting',
    ENDED: 'ended',
  },

  // Embed colors
  COLORS: {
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
  },

  // Channel names (templates)
  CHANNEL_NAMES: {
    DISCUSSION_TEXT: 'thảo-luận',
    DISCUSSION_VOICE: 'Thảo Luận',
    GRAVEYARD: 'nghĩa-địa',
    WOLF_DEN: 'hang-sói',
    SEER: 'tiên-tri',
    GUARD: 'bảo-vệ',
    WITCH: 'phù-thủy',
    HUNTER: 'thợ-săn',
    SLEEP_WOLF: 'sói-gây-mê',
    CURSE_WOLF: 'sói-nguyền',
  },

  // Permission overwrites for channels
  PERMISSIONS: {
    // Dead players can view but not send in graveyard
    GRAVEYARD_DEAD: {
      ViewChannel: true,
      SendMessages: false,
    },

    // Alive players can speak in discussion
    DISCUSSION_ALIVE: {
      SendMessages: true,
      Speak: true,
    },

    // Dead players cannot speak in discussion
    DISCUSSION_DEAD: {
      SendMessages: false,
      Speak: false,
    },

    // Wolves can speak in wolf den
    WOLF_DEN_ALIVE: {
      ViewChannel: true,
      SendMessages: true,
    },

    // Dead wolves cannot speak in wolf den
    WOLF_DEN_DEAD: {
      ViewChannel: true,
      SendMessages: false,
    },
  },

  // Button custom IDs prefix
  BUTTON_PREFIXES: {
    JOIN: 'ww_join',
    LEAVE: 'ww_leave',
    START: 'ww_start',
    CANCEL: 'ww_cancel',
    GUARD: 'ww_guard',
    SEER: 'ww_seer',
    SLEEP_WOLF: 'ww_sleepwolf',
    WOLVES: 'ww_wolves',
    CURSE_WOLF: 'ww_cursewolf',
    WITCH_SAVE: 'ww_witch_save',
    WITCH_POISON: 'ww_witch_poison',
    HUNTER: 'ww_hunter',
    MAYOR_VOTE: 'ww_mayorvote',
    DAY_VOTE: 'ww_dayvote',
    MAYOR_DECIDE: 'ww_mayordecide',
    RESTART: 'ww_restart',
    CLEANUP: 'ww_cleanup',
  },

  // Vote counts
  VOTE_COUNTS: {
    NORMAL_PLAYER: 1,
    MAYOR: 2,
  },

  // Win conditions
  WIN_CONDITIONS: {
    VILLAGERS: 'villagers',
    WOLVES: 'wolves',
  },
};

// Helper functions for config
export const getRoleDisplayName = (roleId) => {
  const roleNames = {
    villager: 'Dân Làng',
    guard: 'Bảo Vệ',
    seer: 'Tiên Tri',
    werewolf: 'Sói Thường',
    sleep_wolf: 'Sói Gây Mê',
    curse_wolf: 'Sói Nguyền',
    witch: 'Phù Thủy',
    hunter: 'Thợ Săn',
  };
  return roleNames[roleId] || 'Không xác định';
};

export const isWolfRole = (roleId) => {
  return ['werewolf', 'sleep_wolf', 'curse_wolf'].includes(roleId);
};

export const getPhaseDisplayName = (phase) => {
  if (phase === 'lobby') return 'Phòng Chờ';
  if (phase.startsWith('night-')) return `Đêm ${phase.split('-')[1]}`;
  if (phase.startsWith('day-')) return `Ngày ${phase.split('-')[1]}`;
  return phase;
};
