// Werewolf Commands Messages Constants
// All embed titles and descriptions for consistent messaging across werewolf commands

import { WEREWOLF_CONFIG } from './config.js';

export const WEREWOLF_MESSAGES = {
  // Common permission errors
  PERMISSIONS: {
    ADMINISTRATOR: {
      TITLE: 'KHÔNG ĐỦ QUYỀN!',
      DESCRIPTION: 'Bạn cần quyền **Quản trị viên** để sử dụng lệnh này.',
    },
  },

  // System errors (common across commands)
  SYSTEM: {
    ERROR: {
      TITLE: 'CÓ LỖI XẢY RA!',
      DESCRIPTION:
        'Vui lòng thử lại hoặc liên hệ Quản Trị Viên nếu lỗi vẫn tiếp tục.',
    },
  },

  // Wwsetup command
  WWSETUP: {
    MISSING_ARGS: {
      DESCRIPTION:
        'Vui lòng cung cấp ID của category!\n\n' +
        '**Cách dùng:** `wwsetup <category_id>`\n' +
        '**Ví dụ:** `wwsetup 1234567890`\n\n' +
        '**Lưu ý:** Bật Developer Mode trong Discord để copy ID category',
    },
    CATEGORY_NOT_FOUND: {
      DESCRIPTION:
        'Không tìm thấy category với ID này!\n\n' +
        'Đảm bảo rằng:\n' +
        '• ID là ID của một **kênh danh mục** (không phải kênh)\n' +
        '• Kênh danh mục tồn tại trong máy chủ này\n' +
        '• Bot có quyền xem category',
    },
    SUCCESS: {
      DESCRIPTION: (categoryName, categoryId) =>
        `**Đã cài đặt category cho game Ma Sói!**\n\n` +
        `**Category:** ${categoryName}\n` +
        `**ID:** \`${categoryId}\`\n\n` +
        `Các kênh game Ma Sói sẽ được tạo trong category này khi bắt đầu trò chơi.`,
      FOOTER: 'Dùng lệnh wwstart để tạo phòng chơi mới',
    },
  },

  // Wwcancel command
  WWCANCEL: {
    NO_ACTIVE_GAME: {
      TITLE: 'KHÔNG CÓ GAME NÀO ĐANG DIỄN RA!',
      DESCRIPTION:
        'Hiện tại không có game Ma Sói nào đang hoạt động trong server này.',
    },
    SUCCESS: {
      TITLE: 'TRÒ CHƠI ĐÃ BỊ HỦY!',
      DESCRIPTION: (deletedChannelsCount, hostId) =>
        `Trò chơi Ma Sói đã được hủy thành công.\n\n` +
        `**Thống kê:**\n` +
        `• Đã xóa **${deletedChannelsCount}** kênh\n` +
        `• Chủ phòng: <@${hostId}>`,
      NEXT_STEP_FIELD: {
        NAME: 'Để tạo game mới',
        VALUE: 'Dùng lệnh `wwstart` để tạo phòng chờ mới.',
      },
    },
  },

  // Wwstart command
  WWSTART: {
    NO_CATEGORY_SETUP: {
      DESCRIPTION:
        '**Chưa cài đặt category cho game Ma Sói!**\n\n' +
        'Admin vui lòng dùng lệnh `wwsetup <category_id>` để cài đặt trước.',
    },
    GAME_ALREADY_RUNNING: {
      DESCRIPTION:
        '**Đã có game Ma Sói đang chạy!**\n\n' +
        'Bot chỉ hỗ trợ 1 game cùng lúc. Vui lòng chờ game kết thúc.',
    },
    LOBBY: {
      TITLE: 'PHÒNG CHỜ MA SÓI',
      DESCRIPTION: (hostId, playerCount) =>
        `Một đêm đen tối đang chờ đợi... Hãy tập hợp dân làng!\n\n` +
        `Chủ phòng: <@${hostId}>\n` +
        `Chế độ: Cơ bản\n` +
        `Người chơi: ${playerCount}/${WEREWOLF_CONFIG.MAX_PLAYERS}`,
      PLAYER_LIST_FIELD: {
        NAME: 'DANH SÁCH NGƯỜI CHƠI',
        EMPTY_VALUE: '_(Chưa có ai tham gia)_',
        NO_PLAYERS: '(Chưa có người chơi)',
      },
      ROLES_FIELD: {
        NAME: 'PHÂN BỔ VAI TRÒ DỰ KIẾN',
        NOT_ENOUGH: `Chưa đủ người chơi (tối thiểu ${WEREWOLF_CONFIG.MIN_PLAYERS} người)`,
        TOO_MANY: `Quá nhiều người chơi (tối đa ${WEREWOLF_CONFIG.MAX_PLAYERS} người)`,
      },
      SETTINGS_FIELD: {
        NAME: 'CÀI ĐẶT THỜI GIAN',
        VALUE: (discussionTime, votingTime) =>
          `Thảo luận ban ngày: **${discussionTime}s**\n` +
          `Bỏ phiếu treo cổ: **${votingTime}s**`,
      },
      FOOTER: `Nhấn "Tham gia" để bước vào làng, "Bắt đầu" khi đủ người (${WEREWOLF_CONFIG.MIN_PLAYERS}-${WEREWOLF_CONFIG.MAX_PLAYERS} người)`,
    },
    BUTTONS: {
      JOIN: 'Tham gia',
      LEAVE: 'Rời',
      START: 'Bắt đầu',
      CANCEL: 'Hủy',
    },
  },

  // Lobby handlers messages
  LOBBY_HANDLERS: {
    JOIN: {
      GAME_NOT_AVAILABLE:
        '⚠️ **Không thể tham gia!**\n\nGame không tồn tại hoặc đã bắt đầu rồi.',
      ALREADY_JOINED: '✋ Bạn đã có mặt trong danh sách rồi!',
      ROOM_FULL: (maxPlayers) =>
        `🚫 **Phòng đã đầy!**\n\nĐã đủ ${maxPlayers} người chơi. Hãy chờ ván sau nhé!`,
      SUCCESS:
        '✅ **Chào mừng đến làng Sói!**\n\nBạn đã tham gia thành công. Hãy chuẩn bị tinh thần cho một đêm dài đầy bí ẩn...',
      ERROR: '❌ Đã xảy ra lỗi khi tham gia!',
    },
    LEAVE: {
      GAME_NOT_AVAILABLE:
        '⚠️ **Không thể rời!**\n\nGame không tồn tại hoặc đã bắt đầu rồi.',
      NOT_JOINED: '❓ Bạn chưa tham gia phòng này mà!',
      SUCCESS: '👋 Bạn đã rời khỏi làng. Hẹn gặp lại!',
      ERROR: '❌ Đã xảy ra lỗi khi rời phòng!',
    },
    START: {
      ONLY_HOST: '🚫 Chỉ chủ phòng mới có quyền bắt đầu trò chơi!',
      NOT_ENOUGH_PLAYERS: (minPlayers, currentCount) =>
        `⚠️ **Chưa đủ người chơi!**\n\nCần tối thiểu **${minPlayers} người** để bắt đầu.\nHiện tại: **${currentCount} người**`,
      TOO_MANY_PLAYERS: (maxPlayers, currentCount) =>
        `🚫 **Quá nhiều người chơi!**\n\nTối đa **${maxPlayers} người**.\nHiện tại: **${currentCount} người**`,
      PREPARING:
        '⏳ **Đang chuẩn bị trò chơi...**\n\n🎭 Đang phân phát vai trò bí mật...\n🏠 Đang tạo các kênh riêng tư...\n\n_Vui lòng chờ 10 giây..._',
      ERROR:
        '❌ **Đã xảy ra lỗi!**\n\nKhông thể bắt đầu game. Vui lòng thử lại sau.',
    },
    CANCEL: {
      GAME_NOT_AVAILABLE:
        '⚠️ **Không thể hủy!**\n\nGame không tồn tại hoặc đã bắt đầu rồi.',
      ONLY_HOST: '🚫 Chỉ chủ phòng mới có quyền hủy game!',
      SUCCESS_EMBED_TITLE: 'Phòng Chơi Đã Hủy',
      SUCCESS_EMBED_DESC:
        'Chủ phòng đã quyết định hủy trò chơi.\n\n_Hãy tạo phòng mới bằng lệnh `.wwstart`_',
      SUCCESS_REPLY: '✅ Đã hủy phòng chơi thành công!',
      ERROR: '❌ Đã xảy ra lỗi khi hủy phòng!',
    },
  },
};
