// Word Chain Game Messages Constants
// All embed titles and descriptions for consistent messaging across commands
// Format: Titles ALL CAPS, Vietnamese only, following standardized patterns

import { COIN_CONFIG } from '../../coin/utils/config.js';

export const WORDCHAIN_MESSAGES = {
  // Permission messages - Format: KHÔNG CÓ QUYỀN
  PERMISSIONS: {
    NO_PERMISSION: {
      TITLE: 'KHÔNG CÓ QUYỀN',
      DESCRIPTION: (permissionName) => `Bạn không có quyền ${permissionName} để sử dụng lệnh này. Vui lòng thử lại hoặc liên hệ Quản Trị Viên.`
    }
  },

  // Error messages - Format: KHÔNG THỂ + [verb]
  ERRORS: {
    GAME_ALREADY_RUNNING: {
      TITLE: 'Không Thể Bắt Đầu Ván Chơi',
      DESCRIPTION:
        'Trò chơi nối từ đang diễn ra ở kênh này và bạn cần dùng kênh khác hoặc tạo lại ván chơi hiện tại.'
    },

    CANNOT_RESET: {
      TITLE: 'Không Thể Tạo Lại Ván Chơi',
      DESCRIPTION:
        'Trò chơi nối từ chưa được thiết lập ở kênh này và bạn cần dùng lệnh `.wcstart` để bắt đầu trước.'
    },

    CANNOT_SEARCH: {
      TITLE: 'Không Thể Tìm Kiếm Từ',
      DESCRIPTION: 'Lệnh tìm kiếm chỉ hoạt động trong kênh có ván chơi nối từ.'
    },

    NO_GAME_RUNNING: {
      TITLE: 'Không Thể Tìm Thấy Ván Chơi',
      DESCRIPTION:
        'Không có ván chơi nào đang diễn ra ở kênh này và bạn cần dùng `.wcstart` để bắt đầu.'
    },

    SEARCH_LIMIT_EXCEEDED: {
      TITLE: 'Không Thể Tìm Kiếm',
      DESCRIPTION: maxSearches =>
        `Bạn đã dùng hết ${maxSearches} lượt tìm kiếm trong ván này và cần đợi ván tiếp theo để tiếp tục sử dụng.`
    },

    SEARCH_NOT_FOUND: {
      TITLE: 'Không Thể Tìm Thấy Từ',
      DESCRIPTION: searchWord =>
        `Không có từ nào bắt đầu bằng "${searchWord}" trong từ điển và bạn cần thử với từ khóa khác.`
    },

    SEARCH_MISSING_INPUT: {
      TITLE: 'Không Thể Thực Hiện Tìm Kiếm',
      DESCRIPTION: 'Bạn cần nhập từ cần tìm và sử dụng cú pháp `.wcsearch <từ>`.'
    },

    SYSTEM_ERROR: {
      TITLE: 'Không Thể Xử Lý Yêu Cầu',
      DESCRIPTION: 'Đã xảy ra lỗi khi xử lý lệnh và bạn cần thử lại hoặc liên hệ Quản Trị Viên.'
    },

    WORD_MISSING: {
      TITLE: 'Không Thể Thêm Từ',
      DESCRIPTION: 'Bạn cần nhập từ muốn thêm và sử dụng cú pháp `.wcadd <từ>`.'
    }
  },

  // Success messages - Format: ĐÃ + [verb] + [object]
  SUCCESS: {
    GAME_STARTED: {
      TITLE: 'Đã Bắt Đầu Ván Chơi',
      DESCRIPTION: 'Trò chơi nối từ đã được khởi động và bạn có thể bắt đầu chơi ngay.',
      START_WORD_FIELD: 'Từ bắt đầu'
    },
    GAME_RESET: {
      TITLE: 'Đã Tạo Lại Ván Chơi',
      DESCRIPTION: 'Ván chơi đã được làm mới và sẵn sàng để bắt đầu.',
      START_WORD_FIELD: 'Từ bắt đầu'
    },
    SEARCH_RESULTS: {
      TITLE: 'Đã Tìm Thấy Từ',
      ADDITIONAL_RESULTS: count => `Và ${count} từ khác...`,
      REMAINING_SEARCHES: 'Lượt tìm kiếm còn lại'
    },
    NEW_GAME_AUTO_STARTED: {
      TITLE: 'Đã Tạo Ván Chơi Mới',
      DESCRIPTION: 'Bạn có thể tiếp tục chơi ván chơi mới.',
      START_WORD_FIELD: 'Từ bắt đầu'
    },
    WORD_ADDED: {
      TITLE: 'Đã Gửi Yêu Cầu Thêm Từ',
      DESCRIPTION: word =>
        `Từ "${word}" đã được gửi cho Quản Trị Viên xem xét. Cảm ơn đóng góp của bạn!`
    }
  },

  // Warning messages - Format: [event] + [cần chú ý/sắp xảy ra]
  WARNINGS: {
    NOT_YOUR_TURN: 'Vui lòng **chờ người khác** nối từ của bạn.',
    WRONG_STARTING_CHAR: lastChar => `Từ của bạn phải bắt đầu bằng chữ **${lastChar}**.`,
    WORD_NOT_IN_DICTIONARY: 'Từ bạn nhập **không có** trong từ điển tiếng Việt.',
    WORD_ALREADY_USED: 'Từ bạn nhập **đã được sử dụng** trước đó.'
  },

  // Info messages - Format: [noun/event] + [đang/đã được + action]
  INFO: {
    GAME_ENDED: {
      TITLE: 'Ván Chơi Đã Kết Thúc',
      WINNER_DESCRIPTION: (winnerUserId, finalWord) =>
        `- Chúc mừng <@${winnerUserId}> đã chiến thắng!\n- Từ cuối cùng là *${finalWord}*.`,
      TOTAL_WORDS_FIELD: 'Tổng số từ',
      TOTAL_PLAYERS_FIELD: 'Số người chơi',
      DURATION_FIELD: 'Thời gian',
      TOP_PLAYERS_FIELD: 'Xếp hạng người chơi'
    }
  },

  // Game transfer messages
  GAME_TRANSFER: {
    CANCELLED: {
      TITLE: 'Trò Chơi Đã Được Chuyển Kênh',
      DESCRIPTION: newChannelId =>
        `Trò chơi nối từ đã được chuyển sang kênh <#${newChannelId}>, vui lòng di chuyển sang đó để chơi.`
    }
  },

  // Help messages
  HELP: {
    MAIN_TITLE: 'Hướng Dẫn Trò Chơi Nối Từ',
    MAIN_DESCRIPTION: 'Dưới đây là tất cả các lệnh và luật chơi của trò chơi nối từ.',

    SECTIONS: {
      MANAGEMENT: {
        NAME: 'Quản lý trò chơi',
        VALUE:
          '1. `.wcstart` (`wct`, `wcgo`) — Bắt đầu trò chơi\n' +
          '2. `.wcreset` (`wcr`) — Xóa ván hiện tại và tạo ván mới'
      },

      HELP_COMMANDS: {
        NAME: 'Các lệnh thường dùng',
        VALUE: maxSearches =>
          `1. \`.wcsearch <từ>\` (\`wcs\`, \`wcfind\`, \`wcf\`, \`wctim\`) — Tìm từ ghép bằng cách nhập từ đầu tiên (tối đa **${maxSearches} lần/ván**)\n` +
          '2. `.wcadd <từ>` (`wca`, `wcthem`) — Gửi đề xuất thêm từ mới chưa có vào từ điển\n' +
          '3. `.wchelp` (`wch`) — Hiển thị hướng dẫn trò chơi nối từ'
      },

      RULES: {
        NAME: 'Luật chơi',
        VALUE:
          '- Mỗi lượt phải nhập **đúng 2 từ** (VD: "áo dài")\n' +
          '- Từ sau bắt đầu bằng **chữ cuối** của từ trước (VD: "áo dài" → "dài tay")\n' +
          '- Từ phải có trong **từ điển tiếng Việt**\n' +
          '- **Không được** dùng lại từ đã chơi\n' +
          '- **Không được** chơi 2 lượt liên tiếp'
      },
      AWARD: {
        NAME: 'Phần thưởng',
        VALUE:
          `**+${COIN_CONFIG.WORDCHAIN_WINNER_BONUS}** ${COIN_CONFIG.EMOJI_MIXX_COIN} cho người thắng\n` +
          `**+${COIN_CONFIG.WORDCHAIN_WORD_REWARD}** ${COIN_CONFIG.EMOJI_MIXX_COIN} cho mỗi từ nối được\n` +
          `**-${COIN_CONFIG.WORDCHAIN_SEARCH_PENALTY}** ${COIN_CONFIG.EMOJI_MIXX_COIN} cho mỗi lần tìm kiếm`
      }
    }
  }
};
