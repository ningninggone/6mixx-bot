/**
 * Blackjack Messages
 * All embed titles and descriptions for consistent messaging
 */

import { COIN_CONFIG } from '../../../coin/utils/config.js';
import { BLACKJACK_CONFIG } from './config.js';

export const BLACKJACK_MESSAGES = {
  // Error messages - Format: KHÔNG THỂ + [verb]
  ERRORS: {
    MISSING_ARGUMENTS: {
      title: 'Không Thể Xử Lý Lệnh',
      description: `Vui lòng nhập số tiền cược.\nCú pháp: \`.blackjack <số tiền cược>\``
    },
    INVALID_BET_AMOUNT: {
      title: 'Không Thể Xử Lý Lệnh',
      description: 'Số tiền cược phải là số nguyên dương.'
    },
    BET_TOO_SMALL: {
      title: 'Không Thể Xử Lý Lệnh',
      description: minBet =>
        `Số tiền cược tối thiểu là ${minBet.toLocaleString('vi-VN')} ${COIN_CONFIG.EMOJI_MIXX_COIN}.`
    },
    INSUFFICIENT_BALANCE: {
      title: 'Không Thể Xử Lý Lệnh',
      description: (currentBalance, betAmount) =>
        `Bạn không đủ coin để đặt cược.\nSố dư hiện tại: ${currentBalance.toLocaleString('vi-VN')} ${COIN_CONFIG.EMOJI_MIXX_COIN}\nSố tiền cược: ${betAmount.toLocaleString('vi-VN')} ${COIN_CONFIG.EMOJI_MIXX_COIN}.`
    },
    ALREADY_PLAYING: {
      title: 'Không Thể Xử Lý Lệnh',
      description:
        'Bạn đang có một ván game đang diễn ra. Vui lòng hoàn thành ván hiện tại trước khi bắt đầu ván mới.'
    },
    GAME_NOT_FOUND: {
      title: 'Không Thể Xử Lý Lệnh',
      description: 'Không tìm thấy ván game của bạn. Vui lòng bắt đầu ván mới.'
    },
    INVALID_GAME_STATE: {
      title: 'Không Thể Xử Lý Lệnh',
      description: 'Hành động này không thể thực hiện ở trạng thái hiện tại của game.'
    },
    CANNOT_DOUBLE: {
      title: 'Không Thể Xử Lý Lệnh',
      description: (currentBalance, betAmount) =>
        `Bạn không đủ coin để nhân đôi cược.\nSố dư hiện tại: ${currentBalance.toLocaleString('vi-VN')} ${COIN_CONFIG.EMOJI_MIXX_COIN}\nCần thêm: ${betAmount.toLocaleString('vi-VN')} ${COIN_CONFIG.EMOJI_MIXX_COIN}.`
    },
    GAME_TIMEOUT: {
      title: 'Hết Thời Gian',
      description:
        'Bạn đã không thực hiện hành động trong thời gian quy định. Ván game đã kết thúc.'
    },
    SYSTEM_ERROR: {
      title: 'Không Thể Xử Lý Yêu Cầu',
      description: 'Đã xảy ra lỗi hệ thống, vui lòng thử lại sau.'
    },
    UNAUTHORIZED: {
      title: 'Không Thể Xử Lý',
      description: 'Chỉ người chơi của ván game này mới có thể thực hiện hành động này.'
    }
  },

  // Success messages - Format: ĐÃ + [verb] + [object]
  SUCCESS: {
    GAME_STARTED: {
      title: '🎰 Ván Blackjack Đã Bắt Đầu',
      description: 'Ván game đã được khởi tạo. Hãy chọn hành động của bạn.'
    },
    ACTION_SUCCESS: {
      title: 'Đã Thực Hiện',
      description: 'Hành động đã được xử lý thành công.'
    },
    CANCELLED: {
      title: 'Đã Hủy',
      description: 'Bạn đã hủy ván game.'
    }
  },

  // Confirmation screen messages
  CONFIRMATION: {
    title: 'Xác Nhận Đặt Cược Xì Dách',
    FIELDS: {
      BET_AMOUNT: 'Tiền cược',
      BALANCE: 'Số dư hiện tại',
      BALANCE_AFTER_BET: 'Số dư sau cược',
      WARNING: 'Cảnh báo',
      WARNING_VALUE:
        '- Hiện tại, bạn không có đủ tiền để *Nhân đôi cược*.\n- Hãy cân nhắc nếu không muốn số dư tài khoản của mình có thể bị âm.'
    }
  },

  // Dealing animation messages
  DEALING: {
    title: 'Đang chia bài...',
    FIELDS: {
      DEALER_CARDS: 'Bài nhà cái',
      PLAYER_CARDS: 'Bài của bạn',
      STATUS: 'Trạng thái'
    },
    PLACEHOLDER: 'Đang chia bài...',
    DEALING_CARD: 'Đang chia bài...'
  },

  // Game state messages
  GAME_STATE: {
    PLAYER_TURN: {
      title: 'Lượt của bạn'
    },
    DEALER_TURN: {
      title: 'Lượt nhà cái'
    },
    FINISHED: {
      title: 'Kết quả ván chơi'
    },
    FIELDS: {
      PLAYER_CARDS: 'Bài của bạn',
      DEALER_CARDS: 'Bài nhà cái',
      COIN_CHANGE: 'Thay đổi',
      NEW_BALANCE: 'Số dư mới',
      BET_AMOUNT: 'Tiền cược',
      BALANCE: 'Số dư',
      STATUS: 'Trạng thái',
      WAITING_ACTION: 'Đang chờ bạn chọn hành động',
      DETAILS: 'Chi tiết'
    }
  },

  // Loading messages
  LOADING: {
    title: 'Đang xử lý...',
    HIT_DESCRIPTION: 'Đang rút bài cho bạn...',
    STAND_DESCRIPTION: 'Đang chuyển lượt cho nhà cái...',
    DOUBLE_DESCRIPTION: 'Đang rút bài...',
    WAIT_FIELD: 'Vui lòng đợi',
    HIT_MESSAGE: 'Đang xử lý hành động của bạn...',
    STAND_MESSAGE: 'Nhà cái đang rút bài...',
    DOUBLE_MESSAGE: 'Đang rút bài...'
  },

  // Result messages
  RESULT: {
    PLAYER_WIN: {
      title: 'Bạn thắng!'
    },
    PLAYER_LOSE: {
      title: 'Bạn thua'
    },
    PUSH: {
      title: 'Hòa'
    },
    PLAYER_BUST: {
      title: 'Bạn đã quá 21 điểm'
    },
    DEALER_BUST: {
      title: 'Nhà cái đã quá 21 điểm - Bạn thắng!'
    },
    BLACKJACK: {
      title: 'Blackjack!'
    },
    TWO_ACES: {
      title: 'Đôi A - Thắng ngay!'
    },
    XI_BAN: {
      title: 'Xì Bàn - Thắng ngay!'
    },
    XI_LAT: {
      title: 'Xì Lát - Thắng ngay!'
    },
    TWENTY_ONE: {
      title: '21 điểm - Thắng ngay!'
    }
  },

  // Help messages
  HELP: {
    MAIN_TITLE: 'Hướng Dẫn Trò Chơi Xì Dách',
    MAIN_DESCRIPTION: 'Xì Dách là trò chơi bài. Mục tiêu là có điểm gần 21 nhất mà không vượt quá.',

    SECTIONS: {
      USER_COMMANDS: {
        NAME: 'Lệnh Người Dùng',
        VALUE:
          '`.blackjack <số tiền cược>` - Bắt đầu ván game mới\n' +
          '`.blackjackhelp` - Hiển thị hướng dẫn này'
      },
      RULES: {
        NAME: 'Quy Tắc Chơi',
        VALUE:
          '• Bắt đầu: Mỗi người 2 lá bài (nhà cái có 1 lá úp)\n' +
          '• Hành động:\n' +
          '  • **Rút bài**: Rút thêm 1 lá\n' +
          '  • **Giữ bài**: Dừng lại, nhà cái chơi\n' +
          '  • **Nhân đôi**: Nhân đôi cược, rút 1 lá rồi dừng\n' +
          '• Nhà cái rút đến khi ≥ 17 điểm\n' +
          '• > 21 điểm = THUA\n' +
          '• **Xì Bàn** (2 Át) hoặc **Xì Lát** (Át + 10/J/Q/K): Cả hai có → HÒA, chỉ bạn có → Thắng x2, chỉ nhà cái có → Thua'
      },
      SCORING: {
        NAME: 'Cách Tính Điểm',
        VALUE:
          '• Số (2-10): Giá trị số\n' +
          '• J, Q, K: 10 điểm\n' +
          '• **Át (A)**:\n' +
          '  • 2 lá: Át = 11\n' +
          '  • 3+ lá: Át = 10 hoặc 1 (tự động chọn để không quá 21)\n' +
          '  • Có 2+ Át từ 3 lá trở lên: Át = 1'
      },
      RESULT_RULES: {
        NAME: 'Xét Kết Quả',
        VALUE:
          '• Bằng điểm hoặc cả hai > 21 → **HÒA**\n' +
          '• Bạn > nhà cái và ≤ 21 → **THẮNG**\n' +
          '• Nhà cái > bạn và ≤ 21 → **THUA**\n' +
          '• Nhà cái > 21 và bạn ≤ 21 → **THẮNG**\n' +
          '• Bạn > 21 → **THUA**'
      },
      PAYOUTS: {
        NAME: 'Tỷ Lệ Trả Thưởng',
        VALUE:
          `• **Xì Bàn/Xì Lát**: Thắng x2 (nhận 3× cược) - Nếu nhà cái cũng có thì hòa\n` +
          `• **21 điểm**: Thắng x1 (nhận 2× cược) - Nếu nhà cái cũng có thì hòa\n` +
          `• **Thắng thường/Nhà cái quá 21**: Thắng x1 (nhận 2× cược)\n` +
          `• **Thua**: Mất toàn bộ tiền cược\n` +
          `• **Hòa**: Hoàn lại tiền cược\n` +
          `• **Tối thiểu**: ${BLACKJACK_CONFIG.MIN_BET.toLocaleString('vi-VN')} ${COIN_CONFIG.EMOJI_MIXX_COIN}`
      }
    }
  }
};
