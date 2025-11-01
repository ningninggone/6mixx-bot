// Word Chain Game Messages Constants
// All embed titles and descriptions for consistent messaging across commands
// Format: Titles ALL CAPS, Vietnamese only, following standardized patterns

export const WORDCHAIN_MESSAGES = {
  // Error messages - Format: KHÔNG THỂ + [verb]
  ERRORS: {
    PERMISSION_DENIED: {
      TITLE: 'KHÔNG THỂ THỰC HIỆN LỆNH',
      DESCRIPTION:
        'Bạn không có quyền thực hiện lệnh này. Vui lòng liên hệ quản trị viên để được hỗ trợ.',
    },
    GAME_ALREADY_RUNNING: {
      TITLE: 'KHÔNG THỂ BẮT ĐẦU GAME',
      DESCRIPTION:
        'Trò chơi nối từ đang diễn ra ở kênh này. Vui lòng dùng kênh khác hoặc reset game hiện tại.',
    },
    CANNOT_RESET: {
      TITLE: 'KHÔNG THỂ KHỞI TẠO LẠI GAME',
      DESCRIPTION:
        'Trò chơi nối từ chưa được thiết lập ở kênh này. Vui lòng dùng lệnh `.wcstart` để bắt đầu game trước.',
    },
    CANNOT_SEARCH: {
      TITLE: 'KHÔNG THỂ TÌM KIẾM TỪ',
      DESCRIPTION:
        'Lệnh này chỉ có thể sử dụng ở kênh đang chơi nối từ. Vui lòng chuyển đến kênh game để sử dụng.',
    },
    NO_GAME_RUNNING: {
      TITLE: 'KHÔNG THỂ TÌM THẤY GAME',
      DESCRIPTION:
        'Không có game nào đang diễn ra ở kênh này. Vui lòng dùng lệnh `.wcstart` để bắt đầu game.',
    },
    SEARCH_LIMIT_EXCEEDED: {
      TITLE: 'KHÔNG THỂ TÌM KIẾM',
      DESCRIPTION: (maxSearches) =>
        `Bạn đã sử dụng hết ${maxSearches} lượt tìm kiếm trong lần chơi này. Vui lòng đợi game tiếp theo để tiếp tục sử dụng tính năng này.`,
    },
    SEARCH_NOT_FOUND: {
      TITLE: 'KHÔNG THỂ TÌM THẤY TỪ',
      DESCRIPTION: (searchWord) =>
        `Không có từ nào bắt đầu bằng "${searchWord}" trong từ điển. Vui lòng thử với từ khóa khác.`,
    },
    SEARCH_MISSING_INPUT: {
      TITLE: 'KHÔNG THỂ THỰC HIỆN TÌM KIẾM',
      DESCRIPTION:
        'Vui lòng nhập từ cần tìm kiếm. Cách dùng: `.wcsearch <từ>` (ví dụ: `.wcsearch áo`).',
    },
    SYSTEM_ERROR: {
      TITLE: 'KHÔNG THỂ XỬ LÝ YÊU CẦU',
      DESCRIPTION:
        'Đã xảy ra lỗi không mong muốn khi xử lý lệnh. Vui lòng thử lại sau hoặc liên hệ quản trị viên để được hỗ trợ.',
    },
  },

  // Success messages - Format: ĐÃ + [verb] + [object]
  SUCCESS: {
    GAME_STARTED: {
      TITLE: 'ĐÃ BẮT ĐẦU GAME',
      DESCRIPTION:
        'Trò chơi nối từ đã được khởi động ở kênh này. Bạn có thể bắt đầu chơi ngay.',
      START_WORD_FIELD: 'Từ bắt đầu',
    },
    GAME_RESET: {
      TITLE: 'ĐÃ KHỞI TẠO LẠI GAME',
      DESCRIPTION:
        'Trò chơi nối từ đã được làm mới. Game mới đã sẵn sàng để bắt đầu.',
      START_WORD_FIELD: 'Từ bắt đầu mới',
    },
    SEARCH_RESULTS: {
      TITLE: 'ĐÃ TÌM THẤY TỪ',
      ADDITIONAL_RESULTS: (count) => `Và ${count} từ khác...`,
      REMAINING_SEARCHES: 'Lượt tìm kiếm còn lại',
    },
    NEW_GAME_AUTO_STARTED: {
      TITLE: 'ĐÃ KHỞI TẠO GAME MỚI',
      DESCRIPTION:
        'Trò chơi nối từ mới đã được tự động khởi động. Bạn có thể tiếp tục chơi ngay.',
      START_WORD_FIELD: 'Từ bắt đầu',
    },
  },

  // Warning messages - Format: [event] + [cần chú ý/sắp xảy ra]
  WARNINGS: {
    NOT_YOUR_TURN: {
      TITLE: 'CHƯA ĐẾN LƯỢT CHƠI',
      DESCRIPTION:
        'Bạn đã chơi lượt trước đó. Vui lòng đợi người chơi khác thực hiện lượt của họ.',
    },
    WRONG_STARTING_CHAR: {
      TITLE: 'TỪ BẮT ĐẦU SAI',
      DESCRIPTION: (lastChar) =>
        `Từ của bạn phải bắt đầu bằng chữ \`${lastChar}\`. Vui lòng kiểm tra lại từ trước đó.`,
    },
    WORD_NOT_IN_DICTIONARY: {
      TITLE: 'TỪ KHÔNG HỢP LỆ',
      DESCRIPTION:
        'Từ bạn nhập không có trong từ điển tiếng Việt. Vui lòng sử dụng từ hợp lệ và thử lại.',
    },
    WORD_ALREADY_USED: {
      TITLE: 'TỪ ĐÃ ĐƯỢC SỬ DỤNG',
      DESCRIPTION:
        'Từ này đã được sử dụng trong game hiện tại. Vui lòng chọn từ khác để tiếp tục.',
    },
  },

  // Info messages - Format: [noun/event] + [đang/đã được + action]
  INFO: {
    GAME_ENDED: {
      TITLE: 'GAME ĐÃ KẾT THÚC',
      WINNER_DESCRIPTION: (winnerUserId, finalWord) =>
        `Chúc mừng <@${winnerUserId}> đã chiến thắng! Không còn từ nào có thể nối tiếp từ \`${finalWord}\`.`,
      TOTAL_WORDS_FIELD: 'Tổng số từ',
      TOTAL_PLAYERS_FIELD: 'Số người chơi',
      DURATION_FIELD: 'Thời gian',
      TOP_PLAYERS_FIELD: 'Top người chơi',
    },
    HELP_DISPLAYED: {
      TITLE: 'HƯỚNG DẪN ĐANG ĐƯỢC HIỂN THỊ',
      DESCRIPTION:
        'Trò chơi nối từ tiếng Việt - Nối từ ghép 2 chữ, từ sau bắt đầu bằng chữ cuối của từ trước.',
    },
  },

  // Game transfer messages
  GAME_TRANSFER: {
    CANCELLED: {
      TITLE: 'GAME ĐÃ ĐƯỢC CHUYỂN KÊNH',
      DESCRIPTION: (newChannelId) =>
        `Trò chơi nối từ đã được chuyển sang kênh <#${newChannelId}>. Vui lòng tiếp tục chơi ở kênh mới.`,
    },
  },

  // Help messages
  HELP: {
    MAIN_TITLE: 'HƯỚNG DẪN ĐANG ĐƯỢC HIỂN THỊ',
    MAIN_DESCRIPTION:
      'Trò chơi nối từ tiếng Việt - Nối từ ghép 2 chữ, từ sau bắt đầu bằng chữ cuối của từ trước.',

    SECTIONS: {
      MANAGEMENT: {
        NAME: 'QUẢN LÝ TRÒ CHƠI',
        VALUE:
          '`.wcstart` (`wct`, `wcgo`) - Bắt đầu trò chơi nối từ\n' +
          '`.wcreset` (`wcr`) - Reset và tạo trò chơi mới',
      },
      HELP_COMMANDS: {
        NAME: 'TRỢ GIÚP',
        VALUE: (maxSearches) =>
          `\`.wcsearch <từ>\` (\`wcs\`, \`wcfind\`, \`wcf\`) - Tìm từ bắt đầu bằng chữ cho trước (tối đa ${maxSearches} lần/game)\n` +
          '`.wchelp` (`wch`) - Hiển thị hướng dẫn này',
      },
      RULES: {
        NAME: 'LUẬT CHƠI',
        VALUE:
          '- Mỗi lượt nhắn **đúng 2 từ** (VD: "áo dài")\n' +
          '- Từ sau bắt đầu bằng **từ cuối** của từ trước (VD: "áo dài" → "dài tay")\n' +
          '- Từ phải có trong **từ điển tiếng Việt**\n' +
          '- **Không được** dùng từ đã sử dụng\n' +
          '- **Không được** chơi 2 lượt liên tiếp\n',
      },
    },
  },
};
