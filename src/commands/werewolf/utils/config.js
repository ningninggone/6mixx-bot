/**
 * CẤU HÌNH GAME MA SÓI - WEREWOLF GAME CONFIGURATION
 *
 * File này chứa tất cả các giá trị cấu hình quan trọng cho hệ thống game Ma Sói.
 * Tất cả các timing, limits, và settings được định nghĩa tập trung ở đây để dễ quản lý và thay đổi.
 *
 * @author 6mixx-bot Development Team
 * @version 1.0.0
 */

export const WEREWOLF_CONFIG = {
  /**
   * ============================================================================
   * GIỚI HẠN NGƯỜI CHƠI - PLAYER LIMITS
   * ============================================================================
   *
   * Xác định số lượng người chơi tối thiểu và tối đa cho một ván game.
   * Những giá trị này ảnh hưởng đến việc validate khi join và start game.
   */
  MIN_PLAYERS: 5, // Số người tối thiểu để bắt đầu game (phải đủ roles cơ bản)
  MAX_PLAYERS: 20, // Số người tối đa (giới hạn Discord thread capacity)

  /**
   * ============================================================================
   * CÀI ĐẶT MẶC ĐỊNH GAME - DEFAULT GAME SETTINGS
   * ============================================================================
   *
   * Thời gian mặc định cho các phase trong game (tính bằng giây).
   * Những giá trị này được sử dụng khi tạo lobby mới.
   */
  DEFAULT_SETTINGS: {
    discussionTime: 120, // Thời gian thảo luận ban ngày (100 giây = ~1.5 phút)
    votingTime: 20, // Thời gian bỏ phiếu treo cổ (30 giây)
    nightActionTime: 30, // Thời gian thực hiện hành động ban đêm (20 giây cho mỗi role)
    wolvesDiscussionTime: 60 // Thời gian sói thảo luận trong hang (60 giây)
  },

  /**
   * ============================================================================
   * THỜI GIAN HÀNH ĐỘNG - ACTION TIMING (milliseconds)
   * ============================================================================
   *
   * Tất cả các delay, timeout và interval trong game.
   * Đơn vị: milliseconds (1000ms = 1 giây)
   */
  TIMING: {
    /**
     * Delay giữa các hành động ban đêm
     * Tạo khoảng nghỉ để player kịp đọc message và suy nghĩ
     */
    ACTION_DELAY: 1000, // 1 giây delay giữa các night actions

    /**
     * Delay giả lập cho role đã chết
     * Ngăn lộ thông tin role đã chết thực sự
     */
    DEAD_ROLE_DELAY: 10000, // 10 giây - thời gian fake action cho dead roles

    /**
     * Delays cho chuyển đổi game phases
     */
    START_GAME_DELAY: 2000, // 2 giây - delay trước khi start night sau lobby
    PHASE_TRANSITION_DELAY: 3000, // 3 giây - delay giữa các phase (day->night, etc.)

    /**
     * Delays liên quan đến DM roles
     */
    START_GAME_ROLE_DM_DELAY: 15000, // 15 giây - delay sau gửi DM roles trước start

    /**
     * Timeouts cho actions đặc biệt
     */
    HUNTER_SHOOT_TIMEOUT: 30000, // 30 giây - thời gian hunter có để bắn

    /**
     * Auto-delete timeouts cho messages
     */
    ERROR_MESSAGE_TIMEOUT: 5000, // 5 giây - tự xóa error messages
    LOBBY_MESSAGE_AUTO_DELETE: 5000, // 5 giây - tự xóa lobby messages
    SETUP_ERROR_TIMEOUT: 10000, // 10 giây - timeout cho setup errors

    /**
     * Cảnh báo countdown trong discussion
     * Đếm ngược để thông báo thời gian còn lại
     */
    DISCUSSION_WARNING_30S: 30, // Cảnh báo khi còn 30 giây
    DISCUSSION_WARNING_10S: 10, // Cảnh báo khi còn 10 giây

    /**
     * Khoảng thời gian check status
     * Sử dụng cho countdown timers và status checks
     */
    STATUS_CHECK_INTERVAL: 1000 // Check mỗi 1 giây cho countdown và status
  },

  /**
   * ============================================================================
   * ID CÁC VAI TRÒ - ROLE IDENTIFIERS
   * ============================================================================
   *
   * Định nghĩa unique ID cho từng vai trò trong game.
   * Những ID này được sử dụng để:
   * - Gán role cho players
   * - Validate actions
   * - Hiển thị thông tin role
   */
  ROLES: {
    VILLAGER: 'villager', // Dân làng - không có kỹ năng đặc biệt
    GUARD: 'guard', // Bảo vệ - bảo vệ người khỏi sói cắn
    SEER: 'seer', // Tiên tri - soi để biết sói/dân
    WEREWOLF: 'werewolf', // Sói thường - cắn người mỗi đêm
    SLEEP_WOLF: 'sleep_wolf', // Sói gây mê - gây mê người không nói được
    CURSE_WOLF: 'curse_wolf', // Sói nguyền - nguyền biến người thành sói
    WITCH: 'witch', // Phù thủy - có bình cứu và độc
    HUNTER: 'hunter', // Thợ săn - bắn người khi chết
    MAYOR: 'mayor' // Thị trưởng - có 2 phiếu bầu
  },

  /**
   * ============================================================================
   * CÁC GIAI ĐOẠN GAME - GAME PHASES
   * ============================================================================
   *
   * Định nghĩa các phase chính trong vòng lặp game.
   * Mỗi phase có logic xử lý riêng biệt.
   */
  PHASES: {
    LOBBY: 'lobby', // Phòng chờ - chờ người join và start
    NIGHT: 'night', // Ban đêm - các role thực hiện action
    DAY: 'day', // Ban ngày - thảo luận và vote
    VOTING: 'voting', // Đang bỏ phiếu treo cổ
    ENDED: 'ended' // Game kết thúc
  },

  /**
   * ============================================================================
   * TRẠNG THÁI GAME - GAME STATUSES
   * ============================================================================
   *
   * Trạng thái chi tiết hơn của game, sử dụng cho internal logic.
   * Khác với PHASES ở chỗ STATUSES cho biết trạng thái hiện tại chi tiết hơn.
   */
  STATUSES: {
    WAITING: 'waiting', // Đang chờ trong lobby
    STARTING: 'starting', // Đang khởi động game
    NIGHT: 'night', // Đang trong phase đêm
    DAY: 'day', // Đang trong phase ngày
    VOTING: 'voting', // Đang trong quá trình vote
    ENDED: 'ended' // Game đã kết thúc
  },

  /**
   * ============================================================================
   * TÊN CÁC CHANNELS - CHANNEL NAMES
   * ============================================================================
   *
   * Template names cho các channels và threads được tạo trong game.
   * Những tên này được sử dụng để tạo channels động.
   */
  CHANNEL_NAMES: {
    DISCUSSION_TEXT: 'thảo-luận', // Channel thảo luận chính (text)
    DISCUSSION_VOICE: 'Thảo Luận', // Voice channel cho thảo luận
    GRAVEYARD: 'nghĩa-địa', // Thread cho người chết
    WOLF_DEN: 'hang-sói', // Thread riêng cho đàn sói
    SEER: 'tiên-tri', // Channel cho tiên tri (nếu cần)
    GUARD: 'bảo-vệ', // Channel cho bảo vệ (nếu cần)
    WITCH: 'phù-thủy', // Channel cho phù thủy (nếu cần)
    HUNTER: 'thợ-săn', // Channel cho thợ săn (nếu cần)
    SLEEP_WOLF: 'sói-gây-mê', // Channel cho sói gây mê (nếu cần)
    CURSE_WOLF: 'sói-nguyền' // Channel cho sói nguyền (nếu cần)
  },

  /**
   * ============================================================================
   * QUYỀN CHANNEL - CHANNEL PERMISSIONS
   * ============================================================================
   *
   * Định nghĩa quyền truy cập cho các channels dựa trên trạng thái player.
   * Sử dụng Discord permission overwrites để control access.
   */
  PERMISSIONS: {
    /**
     * Quyền cho người chết trong graveyard
     * Có thể xem nhưng không được gửi message
     */
    GRAVEYARD_DEAD: {
      ViewChannel: true, // Có thể xem channel
      SendMessages: false // Không được gửi message
    },

    /**
     * Quyền cho người sống trong discussion channel
     */
    DISCUSSION_ALIVE: {
      SendMessages: true, // Được gửi message
      Speak: true // Được nói trong voice
    },

    /**
     * Quyền cho người chết trong discussion channel
     * Không được tham gia thảo luận
     */
    DISCUSSION_DEAD: {
      SendMessages: false, // Không được gửi message
      Speak: false // Không được nói trong voice
    },

    /**
     * Quyền cho sói sống trong wolf den
     */
    WOLF_DEN_ALIVE: {
      ViewChannel: true, // Có thể xem thread
      SendMessages: true // Được thảo luận
    },

    /**
     * Quyền cho sói chết trong wolf den
     * Có thể xem nhưng không được tham gia thảo luận
     */
    WOLF_DEN_DEAD: {
      ViewChannel: true, // Vẫn có thể xem
      SendMessages: false // Không được thảo luận nữa
    }
  },

  /**
   * ============================================================================
   * TIỀN TỐ BUTTON ID - BUTTON CUSTOM ID PREFIXES
   * ============================================================================
   *
   * Prefixes cho Discord button custom IDs.
   * Mỗi button trong game có unique ID để identify action.
   * Format: ww_<action>_<parameters>
   */
  BUTTON_PREFIXES: {
    // Lobby actions
    JOIN: 'ww_join', // Tham gia game
    LEAVE: 'ww_leave', // Rời game
    START: 'ww_start', // Bắt đầu game
    CANCEL: 'ww_cancel', // Hủy game

    // Night actions
    GUARD: 'ww_guard', // Bảo vệ action
    SEER: 'ww_seer', // Tiên tri action
    SLEEP_WOLF: 'ww_sleepwolf', // Sói gây mê action
    WOLVES: 'ww_wolves', // Đàn sói vote
    CURSE_WOLF: 'ww_cursewolf', // Sói nguyền action
    WITCH_SAVE: 'ww_witch_save', // Phù thủy cứu
    WITCH_POISON: 'ww_witch_poison', // Phù thủy độc
    HUNTER: 'ww_hunter', // Thợ săn bắn

    // Day actions
    MAYOR_VOTE: 'ww_mayorvote', // Bầu thị trưởng
    DAY_VOTE: 'ww_dayvote', // Vote treo cổ
    MAYOR_DECIDE: 'ww_mayordecide', // Thị trưởng quyết định

    // End game actions
    RESTART: 'ww_restart', // Chơi lại
    CLEANUP: 'ww_cleanup' // Dọn dẹp
  },

  /**
   * ============================================================================
   * SỐ PHIẾU BẦU - VOTE COUNTS
   * ============================================================================
   *
   * Số phiếu bầu cho từng loại player trong voting.
   * Thị trưởng có nhiều phiếu hơn để cân bằng sức mạnh.
   */
  VOTE_COUNTS: {
    NORMAL_PLAYER: 1, // Người chơi thường: 1 phiếu
    MAYOR: 2 // Thị trưởng: 2 phiếu
  },

  /**
   * ============================================================================
   * ĐIỀU KIỆN CHIẾN THẮNG - WIN CONDITIONS
   * ============================================================================
   *
   * Các điều kiện để chiến thắng game.
   * Phe nào đạt điều kiện trước sẽ thắng.
   */
  WIN_CONDITIONS: {
    VILLAGERS: 'villagers', // Dân làng thắng khi tiêu diệt hết sói
    WOLVES: 'wolves' // Sói thắng khi số sói >= số dân làng
  }
};

/**
 * ============================================================================
 * HÀM HELPER CHO CONFIG - CONFIG HELPER FUNCTIONS
 * ============================================================================
 *
 * Các utility functions để làm việc với config values.
 * Những functions này giúp convert giữa internal IDs và display names.
 */

/**
 * Lấy tên hiển thị của role từ role ID
 * @param {string} roleId - ID của role (ví dụ: 'werewolf', 'guard')
 * @returns {string} Tên hiển thị bằng tiếng Việt
 *
 * @example
 * getRoleDisplayName('werewolf') // → 'Sói Thường'
 * getRoleDisplayName('guard')    // → 'Bảo Vệ'
 */
export const getRoleDisplayName = roleId => {
  const roleNames = {
    villager: 'Dân Làng', // Role không có kỹ năng đặc biệt
    guard: 'Bảo Vệ', // Bảo vệ người khỏi sói cắn
    seer: 'Tiên Tri', // Soi để biết sói/dân
    werewolf: 'Sói Thường', // Cắn người mỗi đêm
    sleep_wolf: 'Sói Gây Mê', // Gây mê người không nói được
    curse_wolf: 'Sói Nguyền', // Nguyền biến người thành sói
    witch: 'Phù Thủy', // Có bình cứu và độc
    hunter: 'Thợ Săn' // Bắn người khi chết
  };
  return roleNames[roleId] || 'Không xác định';
};

/**
 * Kiểm tra xem role có phải là sói không
 * @param {string} roleId - ID của role cần kiểm tra
 * @returns {boolean} True nếu là role sói, false nếu không
 *
 * @example
 * isWolfRole('werewolf')     // → true
 * isWolfRole('sleep_wolf')   // → true
 * isWolfRole('curse_wolf')   // → true
 * isWolfRole('villager')     // → false
 */
export const isWolfRole = roleId => {
  return ['werewolf', 'sleep_wolf', 'curse_wolf'].includes(roleId);
};

/**
 * Lấy tên hiển thị của game phase
 * @param {string} phase - Phase ID (ví dụ: 'lobby', 'night-1', 'day-2')
 * @returns {string} Tên hiển thị bằng tiếng Việt
 *
 * @example
 * getPhaseDisplayName('lobby')   // → 'Phòng Chờ'
 * getPhaseDisplayName('night-1') // → 'Đêm 1'
 * getPhaseDisplayName('day-2')   // → 'Ngày 2'
 */
export const getPhaseDisplayName = phase => {
  if (phase === 'lobby') return 'Phòng Chờ';
  if (phase.startsWith('night-')) return `Đêm ${phase.split('-')[1]}`;
  if (phase.startsWith('day-')) return `Ngày ${phase.split('-')[1]}`;
  return phase;
};
