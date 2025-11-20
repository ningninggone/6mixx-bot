// Word Chain Game Messages Constants
// All embed titles and descriptions for consistent messaging across commands
// Format: Titles ALL CAPS, Vietnamese only, following standardized patterns

import { COIN_CONFIG } from '../../coin/utils/config.js';

export const WORDCHAIN_MESSAGES = {
  // Permission messages - Format: KHÔNG CÓ QUYỀN
  PERMISSIONS: {
    NO_PERMISSION: {
      title: 'KHÔNG CÓ QUYỀN',
      description: permissionName =>
        `Bạn không có quyền ${permissionName} để sử dụng lệnh này. Vui lòng thử lại hoặc liên hệ Quản Trị Viên.`
    }
  },

  // Error messages - Format: KHÔNG THỂ + [verb]
  ERRORS: {
    GAME_ALREADY_RUNNING: {
      title: 'Không Thể Bắt Đầu Ván Chơi',
      description:
        'Trò chơi nối từ đang diễn ra ở kênh này và bạn cần dùng kênh khác hoặc tạo lại ván chơi hiện tại.'
    },

    CANNOT_RESET: {
      title: 'Không Thể Tạo Lại Ván Chơi',
      description:
        'Trò chơi nối từ chưa được thiết lập ở kênh này và bạn cần dùng lệnh `.wcstart` để bắt đầu trước.'
    },

    CANNOT_SEARCH: {
      title: 'Không Thể Tìm Kiếm Từ',
      description: 'Lệnh tìm kiếm chỉ hoạt động trong kênh có ván chơi nối từ.'
    },

    NO_GAME_RUNNING: {
      title: 'Không Thể Tìm Thấy Ván Chơi',
      description:
        'Không có ván chơi nào đang diễn ra ở kênh này và bạn cần dùng `.wcstart` để bắt đầu.'
    },

    SEARCH_LIMIT_EXCEEDED: {
      title: 'Không Thể Tìm Kiếm',
      description: maxSearches =>
        `Bạn đã dùng hết ${maxSearches} lượt tìm kiếm trong ván này và cần đợi ván tiếp theo để tiếp tục sử dụng.`
    },

    SEARCH_NOT_FOUND: {
      title: 'Không Thể Tìm Thấy Từ',
      description: searchWord =>
        `Không có từ nào bắt đầu bằng "${searchWord}" trong từ điển và bạn cần thử với từ khóa khác.`
    },

    SEARCH_MISSING_INPUT: {
      title: 'Không Thể Thực Hiện Tìm Kiếm',
      description: 'Bạn cần nhập từ cần tìm và sử dụng cú pháp `.wcsearch <từ>`.'
    },

    SYSTEM_ERROR: {
      title: 'Không Thể Xử Lý Yêu Cầu',
      description: 'Đã xảy ra lỗi khi xử lý lệnh và bạn cần thử lại hoặc liên hệ Quản Trị Viên.'
    },

    WORD_MISSING: {
      title: 'Không Thể Thêm Từ',
      description: 'Bạn cần nhập từ muốn thêm và sử dụng cú pháp `.wcadd <từ>`.'
    }
  },

  // Success messages - Format: ĐÃ + [verb] + [object]
  SUCCESS: {
    GAME_STARTED: {
      title: 'Đã Bắt Đầu Ván Chơi',
      description: 'Trò chơi nối từ đã được khởi động và bạn có thể bắt đầu chơi ngay.',
      START_WORD_FIELD: 'Từ bắt đầu'
    },
    GAME_RESET: {
      title: 'Đã Tạo Lại Ván Chơi',
      description: 'Ván chơi đã được làm mới và sẵn sàng để bắt đầu.',
      START_WORD_FIELD: 'Từ bắt đầu'
    },
    SEARCH_RESULTS: {
      title: 'Đã Tìm Thấy Từ',
      ADDITIONAL_RESULTS: count => `Và ${count} từ khác...`,
      REMAINING_SEARCHES: 'Lượt tìm kiếm còn lại'
    },
    NEW_GAME_AUTO_STARTED: {
      title: 'Đã Tạo Ván Chơi Mới',
      description: 'Bạn có thể tiếp tục chơi ván chơi mới.',
      START_WORD_FIELD: 'Từ bắt đầu'
    },
    WORD_ADDED: {
      title: 'Đã Gửi Yêu Cầu Thêm Từ',
      description: word =>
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
      title: 'Ván Chơi Đã Kết Thúc',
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
      title: 'Trò Chơi Đã Được Chuyển Kênh',
      description: newChannelId =>
        `Trò chơi nối từ đã được chuyển sang kênh <#${newChannelId}>, vui lòng di chuyển sang đó để chơi.`
    }
  },

  // Help messages
  HELP: {
    MAIN_TITLE: 'Hướng Dẫn Trò Chơi Nối Từ',

    SECTIONS: {
      ADMIN_COMMANDS: {
        NAME: 'Lệnh Quản Trị',
        VALUE: commands =>
          commands
            .map(cmd => {
              if (cmd === 'wcstart')
                return '`.wcstart` (`wcst`) — Bắt đầu trò chơi tại một kênh dùng lệnh';
              if (cmd === 'wcreset') return '`.wcreset` (`wcr`) — Xóa ván hiện tại và tạo ván mới';
              return `\`.${cmd}\``;
            })
            .join('\n')
      },
      USER_COMMANDS: {
        NAME: 'Lệnh Người Dùng',
        VALUE: maxSearches =>
          `\`.wcsearch <từ>\` (\`wcs\`) — Tìm từ ghép bằng cách nhập từ đầu tiên (tối đa **${maxSearches} lần/ván**)\n` +
          '`.wcadd <từ>` (`wca`) — Gửi đề xuất thêm từ chưa có vào từ điển\n' +
          '`.wchelp` (`wch`) — Hiển thị hướng dẫn trò chơi nối từ'
      },
      RULES: {
        NAME: 'Luật Chơi',
        VALUE:
          '• Người chơi nối từ dựa trên chữ cái cuối của từ trước\n' +
          '• Từ phải có trong từ điển tiếng Việt\n' +
          '• Không được lặp lại từ đã dùng\n' +
          '• Người nào không thể nối được sẽ thua\n\n' +
          '**Phần thưởng:**\n' +
          `• **+${COIN_CONFIG.WORDCHAIN_WINNER_BONUS}** ${COIN_CONFIG.EMOJI_MIXX_COIN} cho người thắng\n` +
          `• **+${COIN_CONFIG.WORDCHAIN_WORD_REWARD}** ${COIN_CONFIG.EMOJI_MIXX_COIN} cho mỗi từ nối được\n` +
          `• **-${COIN_CONFIG.WORDCHAIN_SEARCH_PENALTY}** ${COIN_CONFIG.EMOJI_MIXX_COIN} cho mỗi lần tìm kiếm`
      }
    }
  }
};
