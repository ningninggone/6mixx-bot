// Werewolf Commands Messages Constants
// All embed titles and descriptions for consistent messaging across werewolf commands
// Format: Titles ALL CAPS, Vietnamese only, following standardized patterns

import { WEREWOLF_CONFIG } from '../config/werewolf.js';

export const WEREWOLF_MESSAGES = {
  // Common permission errors - Format: KHÔNG THỂ + [verb]
  PERMISSIONS: {
    ADMINISTRATOR: {
      TITLE: 'KHÔNG THỂ THỰC HIỆN LỆNH',
      DESCRIPTION:
        'Bạn không có quyền thực hiện lệnh này. Vui lòng liên hệ quản trị viên để được hỗ trợ.',
    },
    NOT_HOST_OR_ADMIN: {
      TITLE: 'KHÔNG THỂ THỰC HIỆN HÀNH ĐỘNG',
      DESCRIPTION:
        'Chỉ chủ phòng hoặc quản trị viên mới có quyền thực hiện hành động này. Vui lòng kiểm tra lại quyền của bạn.',
    },
    ONLY_HOST: {
      TITLE: 'KHÔNG THỂ THỰC HIỆN HÀNH ĐỘNG',
      DESCRIPTION:
        'Chỉ chủ phòng mới có quyền thực hiện hành động này. Vui lòng liên hệ chủ phòng.',
    },
    INVALID_PHASE: {
      TITLE: 'KHÔNG THỂ THỰC HIỆN HÀNH ĐỘNG',
      DESCRIPTION:
        'Thời điểm không phù hợp để thực hiện hành động này. Vui lòng kiểm tra lại giai đoạn hiện tại của trò chơi.',
    },
    NO_PERMISSION: {
      TITLE: 'KHÔNG THỂ THỰC HIỆN HÀNH ĐỘNG',
      DESCRIPTION:
        'Bạn không có quyền thực hiện hành động này. Vui lòng kiểm tra lại vai trò của bạn trong trò chơi.',
    },
  },

  // System errors - Format: KHÔNG THỂ + [verb]
  SYSTEM: {
    ERROR: {
      TITLE: 'KHÔNG THỂ XỬ LÝ YÊU CẦU',
      DESCRIPTION:
        'Đã xảy ra lỗi không mong muốn khi xử lý lệnh. Vui lòng thử lại sau hoặc liên hệ quản trị viên để được hỗ trợ.',
    },
  },

  // Wwsetup command
  WWSETUP: {
    MISSING_ARGS: {
      TITLE: 'KHÔNG THỂ XỬ LÝ LỆNH',
      DESCRIPTION:
        'Cú pháp lệnh không đúng. Vui lòng cung cấp ID của category.\n\n' +
        '**Cách dùng:** `wwsetup <category_id>`\n' +
        '**Ví dụ:** `wwsetup 1234567890`\n\n' +
        '**Lưu ý:** Bật Developer Mode trong Discord để copy ID category',
    },
    CATEGORY_NOT_FOUND: {
      TITLE: 'KHÔNG THỂ TÌM THẤY CATEGORY',
      DESCRIPTION:
        'Không tìm thấy category với ID này. Vui lòng kiểm tra lại.\n\n' +
        'Đảm bảo rằng:\n' +
        '• ID là ID của một **kênh danh mục** (không phải kênh)\n' +
        '• Kênh danh mục tồn tại trong máy chủ này\n' +
        '• Bot có quyền xem category',
    },
    SUCCESS: {
      TITLE: 'ĐÃ CÀI ĐẶT CATEGORY',
      DESCRIPTION: (categoryName, categoryId) =>
        `**Đã cài đặt category cho game Ma Sói thành công!**\n\n` +
        `**Category:** ${categoryName}\n` +
        `**ID:** \`${categoryId}\`\n\n` +
        `Các kênh game Ma Sói sẽ được tạo trong category này khi bắt đầu trò chơi.`,
      FOOTER: 'Dùng lệnh wwstart để tạo phòng chơi mới',
    },
  },

  // Wwcancel command
  WWCANCEL: {
    NO_ACTIVE_GAME: {
      TITLE: 'KHÔNG TÌM THẤY GAME ĐANG HOẠT ĐỘNG',
      DESCRIPTION:
        'Hiện tại không có game Ma Sói nào đang hoạt động trong server này. Vui lòng kiểm tra lại.',
    },
    SUCCESS: {
      TITLE: 'ĐÃ HỦY GAME',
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
      TITLE: 'KHÔNG THỂ TẠO GAME',
      DESCRIPTION:
        '**Chưa cài đặt category cho game Ma Sói!**\n\n' +
        'Quản trị viên vui lòng dùng lệnh `wwsetup <category_id>` để cài đặt trước.',
    },
    GAME_ALREADY_RUNNING: {
      TITLE: 'KHÔNG THỂ BẮT ĐẦU GAME',
      DESCRIPTION:
        '**Đã có game Ma Sói đang chạy!**\n\n' +
        'Bot chỉ hỗ trợ 1 game cùng lúc. Vui lòng chờ game hiện tại kết thúc hoặc hủy game trước đó.',
    },
    LOBBY: {
      TITLE: 'PHÒNG CHỜ ĐANG ĐƯỢC HIỂN THỊ',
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
      GAME_NOT_AVAILABLE: {
        TITLE: 'KHÔNG THỂ THAM GIA',
        DESCRIPTION:
          'Game không tồn tại hoặc đã bắt đầu rồi. Vui lòng kiểm tra lại trạng thái game.',
      },
      ALREADY_JOINED: {
        TITLE: 'ĐÃ THAM GIA',
        DESCRIPTION:
          'Bạn đã có mặt trong danh sách rồi. Hãy đợi game bắt đầu.',
      },
      ROOM_FULL: {
        TITLE: 'PHÒNG ĐÃ ĐẦY',
        DESCRIPTION: (maxPlayers) =>
          `Phòng đã đạt tối đa ${maxPlayers} người chơi. Hãy chờ ván sau nhé!`,
      },
      SUCCESS: {
        TITLE: 'ĐÃ THAM GIA',
        DESCRIPTION:
          '**Chào mừng đến làng Sói!**\n\nBạn đã tham gia thành công. Hãy chuẩn bị tinh thần cho một đêm dài đầy bí ẩn...',
      },
      ERROR: {
        TITLE: 'KHÔNG THỂ XỬ LÝ YÊU CẦU',
        DESCRIPTION:
          'Đã xảy ra lỗi khi tham gia. Vui lòng thử lại sau.',
      },
    },
    LEAVE: {
      GAME_NOT_AVAILABLE: {
        TITLE: 'KHÔNG THỂ RỜI',
        DESCRIPTION:
          'Game không tồn tại hoặc đã bắt đầu rồi. Vui lòng kiểm tra lại.',
      },
      NOT_JOINED: {
        TITLE: 'CHƯA THAM GIA',
        DESCRIPTION:
          'Bạn chưa tham gia phòng này. Vui lòng tham gia trước khi rời.',
      },
      SUCCESS: {
        TITLE: 'ĐÃ RỜI PHÒNG',
        DESCRIPTION:
          'Bạn đã rời khỏi làng. Hẹn gặp lại trong các trò chơi tiếp theo!',
      },
      ERROR: {
        TITLE: 'KHÔNG THỂ XỬ LÝ YÊU CẦU',
        DESCRIPTION:
          'Đã xảy ra lỗi khi rời phòng. Vui lòng thử lại sau.',
      },
    },
    START: {
      ONLY_HOST: {
        TITLE: 'KHÔNG THỂ THỰC HIỆN HÀNH ĐỘNG',
        DESCRIPTION:
          'Chỉ chủ phòng mới có quyền bắt đầu trò chơi. Vui lòng liên hệ chủ phòng.',
      },
      NOT_ENOUGH_PLAYERS: {
        TITLE: 'CHƯA ĐỦ NGƯỜI CHƠI',
        DESCRIPTION: (minPlayers, currentCount) =>
          `Cần tối thiểu **${minPlayers} người** để bắt đầu.\nHiện tại: **${currentCount} người**\n\nVui lòng chờ thêm người chơi.`,
        TITLE_DESC: `Chưa đủ người chơi để bắt đầu game.`,
      },
      TOO_MANY_PLAYERS: {
        TITLE: 'QUÁ NHIỀU NGƯỜI CHƠI',
        DESCRIPTION: (maxPlayers, currentCount) =>
          `Tối đa **${maxPlayers} người**.\nHiện tại: **${currentCount} người**\n\nVui lòng yêu cầu một số người chơi rời phòng.`,
        TITLE_DESC: `Số lượng người chơi vượt quá giới hạn.`,
      },
      PREPARING: {
        TITLE: 'HỆ THỐNG ĐANG XỬ LÝ',
        DESCRIPTION:
          '**Đang chuẩn bị trò chơi...**\n\n' +
          '🎭 Đang phân phát vai trò bí mật...\n' +
          '🏠 Đang tạo các kênh riêng tư...\n\n' +
          '_Vui lòng chờ 10 giây..._',
      },
      GAME_STARTED: {
        TITLE: 'TRÒ CHƠI ĐÃ ĐƯỢC KHỞI ĐỘNG',
        DESCRIPTION:
          '**🌙 TRÒ CHƠI MA SÓI BẮT ĐẦU!**\n\n' +
          'Màn đêm buông xuống, làng mạc yên bình. Nhưng trong bóng tối, những bí mật đang được che giấu...\n\n' +
          'Hãy kiểm tra kênh riêng của bạn để biết vai trò!',
      },
      ERROR: {
        TITLE: 'KHÔNG THỂ XỬ LÝ YÊU CẦU',
        DESCRIPTION:
          'Không thể bắt đầu game. Vui lòng thử lại sau.',
      },
    },
    CANCEL: {
      GAME_NOT_AVAILABLE: {
        TITLE: 'KHÔNG THỂ HỦY',
        DESCRIPTION:
          'Game không tồn tại hoặc đã bắt đầu rồi. Vui lòng kiểm tra lại.',
      },
      ONLY_HOST: {
        TITLE: 'KHÔNG THỂ THỰC HIỆN HÀNH ĐỘNG',
        DESCRIPTION:
          'Chỉ chủ phòng mới có quyền hủy game. Vui lòng liên hệ chủ phòng.',
      },
      SUCCESS_EMBED_TITLE: 'PHÒNG CHỜ ĐÃ ĐƯỢC HỦY',
      SUCCESS_EMBED_DESC:
        'Chủ phòng đã quyết định hủy trò chơi.\n\n_Hãy tạo phòng mới bằng lệnh `.wwstart`_',
      SUCCESS_REPLY: {
        TITLE: 'ĐÃ HỦY PHÒNG',
        DESCRIPTION:
          'Đã hủy phòng chơi thành công. Bạn có thể tạo phòng mới bất cứ lúc nào.',
      },
      ERROR: {
        TITLE: 'KHÔNG THỂ XỬ LÝ YÊU CẦU',
        DESCRIPTION:
          'Đã xảy ra lỗi khi hủy phòng. Vui lòng thử lại sau.',
      },
    },
  },

  // Day action handlers messages
  DAY_ACTION_HANDLERS: {
    VOTE: {
      INVALID_PHASE: {
        TITLE: 'KHÔNG THỂ THỰC HIỆN HÀNH ĐỘNG',
        DESCRIPTION:
          'Thời điểm không phù hợp để bỏ phiếu. Trò chơi không hợp lệ hoặc không phải thời điểm bỏ phiếu. Vui lòng kiểm tra lại.',
      },
      NO_PERMISSION: {
        TITLE: 'KHÔNG THỂ BỎ PHIẾU',
        DESCRIPTION:
          'Bạn không có quyền bỏ phiếu. Vui lòng kiểm tra lại trạng thái của bạn trong trò chơi.',
      },
      SUCCESS: {
        TITLE: 'ĐÃ BỎ PHIẾU',
        DESCRIPTION_SKIP: (message) =>
          `${message}\n\nBạn đã hoàn thành việc bỏ phiếu.`,
        DESCRIPTION_TARGET: (message) =>
          `${message}\n\nBạn đã hoàn thành việc bỏ phiếu.`,
      },
      ERROR: {
        TITLE: 'KHÔNG THỂ XỬ LÝ YÊU CẦU',
        DESCRIPTION:
          'Có lỗi xảy ra khi xử lý phiếu bầu. Vui lòng thử lại sau.',
      },
    },
    MAYOR_VOTE: {
      INVALID_PHASE: {
        TITLE: 'KHÔNG THỂ THỰC HIỆN HÀNH ĐỘNG',
        DESCRIPTION:
          'Thời điểm không phù hợp. Trò chơi không hợp lệ hoặc không phải thời điểm bầu thị trưởng. Vui lòng kiểm tra lại.',
      },
      NO_PERMISSION: {
        TITLE: 'KHÔNG THỂ BỎ PHIẾU',
        DESCRIPTION:
          'Bạn không có quyền bỏ phiếu. Vui lòng kiểm tra lại trạng thái của bạn trong trò chơi.',
      },
      SUCCESS: {
        TITLE: 'ĐÃ BỎ PHIẾU',
        DESCRIPTION: (target) =>
          `Bạn đã bỏ phiếu **<@${target}>** làm thị trưởng.\n\n_Liệu đây có phải quyết định đúng đắn?_`,
      },
      VOTE_ANNOUNCEMENT: {
        TITLE: 'BẦU THỊ TRƯỞNG',
        DESCRIPTION: (target, voteCount) =>
          `**<@${target}>** đã nhận được **${voteCount} phiếu** làm thị trưởng.\n\n_Hãy đợi tất cả mọi người bỏ phiếu..._`,
      },
      ERROR: {
        TITLE: 'KHÔNG THỂ XỬ LÝ YÊU CẦU',
        DESCRIPTION:
          'Có lỗi xảy ra khi xử lý phiếu bầu. Vui lòng thử lại sau.',
      },
    },
    MAYOR_DECIDE: {
      INVALID_PHASE: {
        TITLE: 'KHÔNG THỂ THỰC HIỆN HÀNH ĐỘNG',
        DESCRIPTION:
          'Thời điểm không phù hợp. Trò chơi không hợp lệ hoặc không phải thời điểm quyết định. Vui lòng kiểm tra lại.',
      },
      NO_PERMISSION: {
        TITLE: 'KHÔNG THỂ THỰC HIỆN HÀNH ĐỘNG',
        DESCRIPTION:
          'Chỉ Thị Trưởng mới có quyền quyết định. Vui lòng kiểm tra lại vai trò của bạn.',
      },
      DECISION_ANNOUNCEMENT: {
        TITLE: 'THỊ TRƯỞNG QUYẾT ĐỊNH',
        DESCRIPTION: (decision) =>
          `Thị trưởng đã quyết định: **${decision}**\n\n_Hãy chờ kết quả..._`,
      },
      SKIP_DECISION: {
        TITLE: 'ĐÃ QUYẾT ĐỊNH',
        DESCRIPTION:
          'Bạn đã quyết định tha tất cả. Trò chơi sẽ tiếp tục.',
      },
      TARGET_DECISION: {
        TITLE: 'ĐÃ QUYẾT ĐỊNH',
        DESCRIPTION: (target) =>
          `Bạn đã quyết định treo cổ **<@${target}>**. Quyết định đã được ghi nhận.`,
      },
      PLAYER_NOT_FOUND: {
        TITLE: 'KHÔNG THỂ TÌM THẤY THÀNH VIÊN',
        DESCRIPTION:
          'Không tìm thấy người chơi. Vui lòng kiểm tra lại và thử lại.',
      },
      ANNOUNCEMENT: {
        TITLE: 'THỊ TRƯỞNG RA LỆNH',
        DESCRIPTION: (decision) =>
          `Thị trưởng đã quyết định: **${decision}**\n\n_Quyết định này sẽ ảnh hưởng đến số phận của làng._`,
      },
      ERROR: {
        TITLE: 'KHÔNG THỂ XỬ LÝ YÊU CẦU',
        DESCRIPTION:
          'Có lỗi xảy ra khi xử lý quyết định. Vui lòng thử lại sau.',
      },
    },
  },

  // Night action handlers messages
  NIGHT_ACTION_HANDLERS: {
    INVALID_PHASE: {
      TITLE: 'KHÔNG THỂ THỰC HIỆN HÀNH ĐỘNG',
      DESCRIPTION:
        'Thời điểm không phù hợp. Trò chơi không hợp lệ hoặc không phải thời điểm đêm. Vui lòng kiểm tra lại.',
    },
    NO_PERMISSION: {
      TITLE: 'KHÔNG THỂ THỰC HIỆN HÀNH ĐỘNG',
      DESCRIPTION:
        'Bạn không có quyền thực hiện hành động này. Vui lòng kiểm tra lại vai trò của bạn trong trò chơi.',
    },
    GUARD: {
      SUCCESS: {
        TITLE: 'ĐÃ BẢO VỆ',
        DESCRIPTION: (targetName) =>
          `Bạn đã bảo vệ **${targetName}** đêm nay. Hãy chờ kết quả vào sáng mai.`,
      },
      RESULT: {
        TITLE: 'KẾT QUẢ BẢO VỆ',
        DESCRIPTION: (protectedPlayer) =>
          protectedPlayer
            ? `Bạn đã bảo vệ **${protectedPlayer}** thành công đêm nay.`
            : `Bạn đã không bảo vệ ai đêm nay.`,
      },
      SKIP: {
        TITLE: 'ĐÃ HOÀN THÀNH',
        DESCRIPTION: '**Không bảo vệ ai đêm nay**\n\nHành động đã được ghi nhận.',
      },
    },
    SEER: {
      SUCCESS: {
        TITLE: 'ĐÃ SOI',
        DESCRIPTION: (targetName) =>
          `Bạn đã soi **${targetName}**. Hãy chờ kết quả...`,
      },
      RESULT: {
        TITLE: 'KẾT QUẢ SOI',
        DESCRIPTION: (targetName, isWolf, role) =>
          `**${targetName}** ${isWolf ? '**LÀ SÓI!** 🐺' : '**KHÔNG PHẢI SÓI** ✅'}\n\n` +
          `Vai trò: **${role}**`,
      },
      SKIP: {
        TITLE: 'ĐÃ HOÀN THÀNH',
        DESCRIPTION: '**Không soi ai đêm nay**\n\nHành động đã được ghi nhận.',
      },
    },
    SLEEP_WOLF: {
      SUCCESS: {
        TITLE: 'ĐÃ GÂY MÊ',
        DESCRIPTION: (targetName) =>
          `Bạn đã gây mê **${targetName}** đêm nay. Hãy chờ kết quả...`,
      },
      RESULT: {
        TITLE: 'KẾT QUẢ GÂY MÊ',
        DESCRIPTION: (targetName) =>
          `Bạn đã gây mê **${targetName}** thành công. Người này sẽ không thể thực hiện hành động đêm nay.`,
      },
      SKIP: {
        TITLE: 'ĐÃ HOÀN THÀNH',
        DESCRIPTION:
          '**Không gây mê ai đêm nay**\n\nHành động đã được ghi nhận.',
      },
    },
    WOLVES: {
      SUCCESS: {
        TITLE: 'ĐÃ CHỌN MỒI',
        DESCRIPTION: (targetName) =>
          `Đàn sói đã quyết định tấn công **${targetName}** đêm nay. Hãy chờ kết quả...`,
      },
      SKIP: {
        TITLE: 'ĐÃ HOÀN THÀNH',
        DESCRIPTION:
          '**Không tấn công ai đêm nay**\n\nHành động đã được ghi nhận.',
      },
    },
    CURSE_WOLF: {
      SUCCESS: {
        TITLE: 'ĐÃ NGUYỀN',
        DESCRIPTION: (targetName) =>
          `Bạn đã nguyền rủa **${targetName}** đêm nay. Hãy chờ kết quả...`,
      },
      RESULT: {
        TITLE: 'KẾT QUẢ NGUYỀN RỦA',
        DESCRIPTION: (targetName) =>
          `Bạn đã nguyền rủa **${targetName}** thành công. Người này sẽ không thể thực hiện hành động đêm nay.`,
      },
      SKIP: {
        TITLE: 'ĐÃ HOÀN THÀNH',
        DESCRIPTION:
          '**Không nguyền ai đêm nay**\n\nHành động đã được ghi nhận.',
      },
      NO_TARGET: {
        TITLE: 'KHÔNG CÓ MỤC TIÊU',
        DESCRIPTION:
          'Không có mục tiêu đêm nay. Hành động đã được ghi nhận.',
      },
    },
    WITCH: {
      SAVE: {
        TITLE: 'ĐÃ CỨU',
        DESCRIPTION: (targetName) =>
          `Bạn đã dùng bình cứu để cứu **${targetName}**. Họ sẽ sống sót đêm nay.`,
      },
      SAVE_SKIP: {
        TITLE: 'ĐÃ HOÀN THÀNH',
        DESCRIPTION:
          '**Không dùng bình cứu**\n\nHành động đã được ghi nhận.',
      },
      POISON: {
        TITLE: 'ĐÃ ĐỘC',
        DESCRIPTION: (targetName) =>
          `Bạn đã dùng bình độc để tiêu diệt **${targetName}**. Kết quả sẽ được công bố vào sáng mai.`,
      },
      POISON_SKIP: {
        TITLE: 'ĐÃ HOÀN THÀNH',
        DESCRIPTION:
          '**Không dùng bình độc**\n\nHành động đã được ghi nhận.',
      },
    },
    HUNTER: {
      SUCCESS: {
        TITLE: 'ĐÃ BẮN',
        DESCRIPTION: (targetName) =>
          `Bạn đã bắn **${targetName}**. Kết quả sẽ được công bố khi bạn chết.`,
      },
      SKIP: {
        TITLE: 'ĐÃ HOÀN THÀNH',
        DESCRIPTION:
          '**Không bắn ai**\n\nHành động đã được ghi nhận.',
      },
    },
  },

  // Game loop messages
  GAME_LOOP: {
    NIGHT_START: {
      TITLE: (dayNumber) => `ĐÊM THỨ ${dayNumber} ĐANG ĐƯỢC BẮT ĐẦU`,
      DESCRIPTION:
        `_"Đêm đã buông xuống làng mạc yên bình..._\n\n` +
        `Những ánh đèn dần tắt lị. Tiếng gió rít qua kẽ cửa.\n` +
        `Dân làng đang chìm vào giấc ngủ, không hay biết rằng...\n\n` +
        `**Bóng tối đang cất giấu những bí mật đen tối.**\n\n` +
        `👁️ _Các vai trò đặc biệt, hãy tỉnh dậy và làm nhiệm vụ của mình..._"`,
      FOOTER: 'Hãy kiểm tra kênh riêng của bạn',
    },
    GUARD_WAKE: {
      DESCRIPTION:
        '_Bảo vệ ơi, hãy tỉnh dậy..._',
    },
    GUARD_ACTION: {
      TITLE: 'BẢO VỆ HÀNH ĐỘNG',
      DESCRIPTION:
        'Bạn là **Bảo Vệ**. Nhiệm vụ của bạn là bảo vệ người dân làng khỏi sói.\n\n' +
        'Chọn người bạn muốn bảo vệ đêm nay (không thể bảo vệ cùng người 2 đêm liên tiếp).',
      ACTION_COMPLETE: {
        DESCRIPTION: '_Bảo vệ đã hoàn thành nhiệm vụ, mời đi ngủ..._',
      },
    },
    SEER_WAKE: {
      DESCRIPTION:
        '_Tiên tri ơi, hãy tỉnh dậy..._',
    },
    SEER_ACTION: {
      TITLE: 'TIÊN TRI HÀNH ĐỘNG',
      DESCRIPTION:
        'Bạn là **Tiên Tri**. Nhiệm vụ của bạn là soi người dân làng để tìm ra sói.\n\n' +
        'Chọn người bạn muốn soi đêm nay.',
      ACTION_COMPLETE: {
        DESCRIPTION: '_Tiên tri đã nhìn thấu sự thật, mời đi ngủ..._',
      },
    },
    SLEEP_WOLF_WAKE: {
      DESCRIPTION:
        '_Sói Gây Mê ơi, hãy tỉnh dậy..._',
    },
    SLEEP_WOLF_ACTION: {
      TITLE: 'SÓI GÂY MÊ HÀNH ĐỘNG',
      DESCRIPTION:
        'Bạn là **Sói Gây Mê**. Nhiệm vụ của bạn là gây mê một người dân làng để họ không thể thực hiện hành động đêm nay.\n\n' +
        'Chọn người bạn muốn gây mê đêm nay.',
      ACTION_COMPLETE: {
        DESCRIPTION: '_Sói gây mê đã rải xong làn khói mê, mời đi ngủ..._',
      },
    },
    WOLVES_WAKE: {
      DESCRIPTION:
        '_Đàn sói ơi, hãy tỉnh dậy..._',
    },
    WOLVES_ACTION: {
      TITLE: 'ĐÀN SÓI HÀNH ĐỘNG',
      DESCRIPTION:
        'Bạn là **Sói**. Nhiệm vụ của bạn là tiêu diệt tất cả dân làng.\n\n' +
        'Thảo luận và chọn con mồi của đêm nay.',
      ACTION_COMPLETE: {
        DESCRIPTION: '_Đàn sói đã chọn xong con mồi, mời đi ngủ..._',
      },
    },
    CURSE_WOLF_WAKE: {
      DESCRIPTION:
        '_Sói Nguyền ơi, hãy tỉnh dậy..._',
    },
    CURSE_WOLF_ACTION: {
      TITLE: 'SÓI NGUYỀN HÀNH ĐỘNG',
      DESCRIPTION: (targetName) =>
        `_"Lời nguyền cổ xưa đang chực chờ được thả ra..."_\n\n` +
        `Mục tiêu đêm nay: **${targetName}**\n\n` +
        `Bạn có muốn dùng **lời nguyền độc tố** để biến họ thành Sói?\n` +
        `Nếu đồng ý, họ sẽ **không chết** mà **trở thành đồng loại** của chúng ta.\n\n` +
        `**CHỈ CÓ 1 LẦN DUY NHẤT!** Hãy quyết định thật kỹ.`,
      NO_TARGET: {
        TITLE: 'KHÔNG CÓ MỤC TIÊU',
        DESCRIPTION:
          'Không có mục tiêu đêm nay. Hành động đã được ghi nhận.',
      },
      ACTION_COMPLETE: {
        DESCRIPTION: '_Sói nguyền đã quyết định, mời đi ngủ..._',
      },
    },
    WITCH_WAKE: {
      DESCRIPTION:
        '_Phù thủy ơi, hãy tỉnh dậy..._',
    },
    WITCH_SAVE_ACTION: {
      TITLE: 'PHÙ THỦY - BÌNH CỨU',
      DESCRIPTION:
        'Bạn là **Phù Thủy**. Bạn có 1 bình cứu có thể cứu người bị sói tấn công.\n\n' +
        'Bạn có muốn cứu người bị tấn công đêm nay không?',
    },
    WITCH_POISON_ACTION: {
      TITLE: 'PHÙ THỦY - BÌNH ĐỘC',
      DESCRIPTION:
        'Bạn là **Phù Thủy**. Bạn có 1 bình độc có thể tiêu diệt một người.\n\n' +
        'Chọn người bạn muốn tiêu diệt đêm nay (hoặc bỏ qua).',
    },
    WITCH_ACTION_COMPLETE: {
      DESCRIPTION: '_Phù thủy đã hoàn thành nghi lễ, mời đi ngủ..._',
    },
    HUNTER_ACTION: {
      TITLE: 'THỢ SĂN HÀNH ĐỘNG',
      DESCRIPTION:
        'Bạn là **Thợ Săn**. Khi bạn chết, bạn có thể bắn một người để cùng chết.\n\n' +
        'Chọn người bạn muốn bắn khi bạn chết (hoặc bỏ qua).',
    },
    DAY_START: {
      DESCRIPTION:
        '**Bình minh lên, ánh sáng trở lại làng mạc...**\n\n' +
        'Nhưng bóng tối đêm qua đã để lại dấu vết.',
    },
  },

  // Channel manager messages
  CHANNEL_MANAGER: {
    WOLF_DEN: {
      TITLE: 'HANG SÓI',
      DESCRIPTION: (wolves, getRoleInfo) => {
        const wolvesList = wolves
          .map((p) => `<@${p.userId}> - **${getRoleInfo(p.role)?.name || p.role}**`)
          .join('\n');
        return (
          `_"Máu nóng sôi trong huyết quản, bản năng săn mồi thức tỉnh..."_\n\n` +
          `**Đàn sói của chúng ta:**\n\n` +
          wolvesList +
          `\n\n**Nhiệm vụ:** Tiêu diệt tất cả dân làng!\n` +
          `**Chiến thuật:** Phối hợp chặt chẽ, ẩn mình khôn ngoan\n\n` +
          `_Làng thuộc về chúng ta. Đêm là của chúng ta._`
        );
      },
      FOOTER: 'Hãy săn mồi thông minh!',
    },
    SEER_CHANNEL: {
      TITLE: 'TIÊN TRI',
      DESCRIPTION:
        'Bạn là **Tiên Tri**. Nhiệm vụ của bạn là soi người dân làng để tìm ra sói.\n\n' +
        'Mỗi đêm, bạn có thể soi một người để biết họ có phải sói không.',
    },
    GUARD_CHANNEL: {
      TITLE: 'BẢO VỆ',
      DESCRIPTION:
        'Bạn là **Bảo Vệ**. Nhiệm vụ của bạn là bảo vệ người dân làng khỏi sói.\n\n' +
        'Mỗi đêm, bạn có thể bảo vệ một người (không thể bảo vệ cùng người 2 đêm liên tiếp).',
    },
    WITCH_CHANNEL: {
      TITLE: 'PHÙ THỦY',
      DESCRIPTION:
        'Bạn là **Phù Thủy**. Bạn có 2 bình:\n' +
        '• **Bình cứu**: Cứu người bị sói tấn công\n' +
        '• **Bình độc**: Tiêu diệt một người\n\n' +
        'Mỗi bình chỉ dùng được 1 lần trong cả game.',
    },
    HUNTER_CHANNEL: {
      TITLE: 'THỢ SĂN',
      DESCRIPTION:
        'Bạn là **Thợ Săn**. Khi bạn chết, bạn có thể bắn một người để cùng chết.\n\n' +
        'Chọn người bạn muốn bắn khi bạn chết (hoặc bỏ qua).',
    },
    SLEEP_WOLF_CHANNEL: {
      TITLE: 'SÓI GÂY MÊ',
      DESCRIPTION:
        'Bạn là **Sói Gây Mê**. Nhiệm vụ của bạn là gây mê một người dân làng để họ không thể thực hiện hành động đêm nay.\n\n' +
        'Mỗi đêm, bạn có thể gây mê một người.',
    },
    CURSE_WOLF_CHANNEL: {
      TITLE: 'SÓI NGUYỀN',
      DESCRIPTION:
        'Bạn là **Sói Nguyền**. Nhiệm vụ của bạn là nguyền rủa một người dân làng để họ không thể thực hiện hành động đêm nay.\n\n' +
        'Mỗi đêm, bạn có thể nguyền rủa một người.',
    },
  },

  // End game handlers messages
  END_GAME_HANDLERS: {
    RESTART: {
      INVALID_GAME: {
        TITLE: 'KHÔNG THỂ XỬ LÝ ĐỐI TƯỢNG',
        DESCRIPTION:
          'Trò chơi không hợp lệ hoặc chưa kết thúc. Vui lòng kiểm tra lại.',
      },
      NO_PERMISSION: {
        TITLE: 'KHÔNG THỂ THỰC HIỆN HÀNH ĐỘNG',
        DESCRIPTION:
          'Chỉ chủ phòng hoặc quản trị viên mới có thể bắt đầu lại game. Vui lòng kiểm tra lại quyền của bạn.',
      },
      PREPARING: {
        TITLE: 'HỆ THỐNG ĐANG XỬ LÝ',
        DESCRIPTION:
          '**Đang xóa channels và chuẩn bị game mới...**\n\n_Vui lòng đợi..._',
      },
      SUCCESS: {
        TITLE: 'ĐÃ HOÀN TẤT DỌN DẸP',
        DESCRIPTION:
          `Tất cả kênh đã được xóa.\n\n` +
          `**Sẵn sàng cho game mới!**\n\n` +
          `Dùng lệnh \`.wwstart\` để tạo phòng chơi mới.`,
        FOOTER: 'Hẹn gặp lại trong trò chơi tiếp theo!',
      },
      ERROR: {
        TITLE: 'KHÔNG THỂ XỬ LÝ YÊU CẦU',
        DESCRIPTION:
          'Có lỗi xảy ra khi xóa kênh. Vui lòng thử lại sau.',
      },
    },
    CLEANUP: {
      INVALID_GAME: {
        TITLE: 'KHÔNG THỂ XỬ LÝ ĐỐI TƯỢNG',
        DESCRIPTION:
          'Trò chơi không hợp lệ hoặc chưa kết thúc. Vui lòng kiểm tra lại.',
      },
      NO_PERMISSION: {
        TITLE: 'KHÔNG THỂ THỰC HIỆN HÀNH ĐỘNG',
        DESCRIPTION:
          'Chỉ chủ phòng hoặc quản trị viên mới có thể xóa channels. Vui lòng kiểm tra lại quyền của bạn.',
      },
      PREPARING: {
        TITLE: 'HỆ THỐNG ĐANG XỬ LÝ',
        DESCRIPTION:
          '**Đang xóa channels...**\n\n_Vui lòng đợi..._',
      },
      SUCCESS: {
        TITLE: 'ĐÃ HOÀN TẤT DỌN DẸP',
        DESCRIPTION:
          `Tất cả kênh đã được xóa.\n\n` +
          `Cảm ơn các bạn đã chơi!\n\n` +
          `_Cho đến khi đêm lại buông..._`,
        FOOTER: 'Hẹn gặp lại!',
      },
      ERROR: {
        TITLE: 'KHÔNG THỂ XỬ LÝ YÊU CẦU',
        DESCRIPTION:
          'Có lỗi xảy ra khi xóa kênh. Vui lòng thử lại sau.',
      },
    },
  },
};
