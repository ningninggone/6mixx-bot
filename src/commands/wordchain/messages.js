// Word Chain Game Messages Constants
// All embed titles and descriptions for consistent messaging across commands

export const WORDCHAIN_MESSAGES = {
  // Error messages
  ERRORS: {
    PERMISSION_DENIED: {
      TITLE: 'THIẾU QUYỀN',
      DESCRIPTION: 'Bạn cần có quyền **Quản trị viên** để thực hiện lệnh này.',
    },
    GAME_ALREADY_RUNNING: {
      TITLE: 'KHÔNG THỂ BẮT ĐẦU',
      DESCRIPTION: 'Trò chơi nối từ đang diễn ra ở kênh này.',
    },
    CANNOT_RESET: {
      TITLE: 'KHÔNG THỂ RESET',
      DESCRIPTION: 'Trò chơi nối từ không được thiết lập ở kênh này.',
    },
    CANNOT_SEARCH: {
      TITLE: 'KHÔNG THỂ TÌM KIẾM',
      DESCRIPTION: 'Lệnh này chỉ dùng được ở kênh chơi nối từ.',
    },
    NO_GAME_RUNNING: {
      TITLE: 'KHÔNG CÓ GAME',
      DESCRIPTION: 'Không có game nào đang diễn ra ở kênh này.',
    },
    SEARCH_LIMIT_EXCEEDED: {
      TITLE: 'ĐÃ HẾT LƯỢT TÌM KIẾM',
      DESCRIPTION: (maxSearches) =>
        `Bạn đã sử dụng hết ${maxSearches} lượt tìm kiếm trong lần chơi này.`,
    },
    SEARCH_NOT_FOUND: {
      TITLE: 'KHÔNG TÌM THẤY',
      DESCRIPTION: (searchWord) =>
        `Không có từ nào bắt đầu bằng "${searchWord}".`,
    },
    SEARCH_MISSING_INPUT: {
      TITLE: 'LỖI TÌM KIẾM',
      DESCRIPTION: 'Vui lòng nhập từ cần tìm kiếm!',
    },
    SYSTEM_ERROR: {
      TITLE: 'LỖI HỆ THỐNG',
      DESCRIPTION:
        'Đã xảy ra lỗi không mong muốn khi xử lý lệnh.\n\nVui lòng thử lại hoặc liên hệ **Quản trị viên** để được hỗ trợ.',
    },
  },

  // Success messages
  SUCCESS: {
    GAME_STARTED: {
      TITLE: 'BẮT ĐẦU TRÒ CHƠI',
      DESCRIPTION: 'Trò chơi nối từ đã bắt đầu ở kênh này.',
      START_WORD_FIELD: 'Từ bắt đầu',
    },
    GAME_RESET: {
      TITLE: 'TRÒ CHƠI ĐÃ ĐƯỢC LÀM MỚI',
      DESCRIPTION: 'Trò chơi nối từ đã được làm mới ở kênh này.',
      START_WORD_FIELD: 'Từ bắt đầu mới',
    },
    SEARCH_RESULTS: {
      TITLE: (searchWord) => `Kết quả tìm kiếm: "${searchWord}"`,
      ADDITIONAL_RESULTS: (count) => `Và ${count} từ khác...`,
      REMAINING_SEARCHES: 'Lượt tìm kiếm còn lại',
    },
  },

  // Game transfer/cancel messages
  GAME_TRANSFER: {
    CANCELLED: {
      TITLE: 'TRÒ CHƠI ĐÃ BỊ HỦY',
      DESCRIPTION: (newChannelId) =>
        `Game nối từ đã chuyển sang kênh <#${newChannelId}>.`,
    },
  },

  // Help messages
  HELP: {
    MAIN_TITLE: 'HƯỚNG DẪN TRÒ CHƠI NỐI TỪ TIẾNG VIỆT',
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
