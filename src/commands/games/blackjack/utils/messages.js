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
      TITLE: 'Không Thể Xử Lý Lệnh',
      DESCRIPTION: `Vui lòng nhập số tiền cược.\nCú pháp: \`.blackjack <số tiền cược>\``
    },
    INVALID_BET_AMOUNT: {
      TITLE: 'Không Thể Xử Lý Lệnh',
      DESCRIPTION: 'Số tiền cược phải là số nguyên dương.'
    },
    BET_TOO_SMALL: {
      TITLE: 'Không Thể Xử Lý Lệnh',
      DESCRIPTION: minBet =>
        `Số tiền cược tối thiểu là ${minBet.toLocaleString('vi-VN')} ${COIN_CONFIG.EMOJI_MIXX_COIN}.`
    },
    INSUFFICIENT_BALANCE: {
      TITLE: 'Không Thể Xử Lý Lệnh',
      DESCRIPTION: (currentBalance, betAmount) =>
        `Bạn không đủ coin để đặt cược.\nSố dư hiện tại: ${currentBalance.toLocaleString('vi-VN')} ${COIN_CONFIG.EMOJI_MIXX_COIN}\nSố tiền cược: ${betAmount.toLocaleString('vi-VN')} ${COIN_CONFIG.EMOJI_MIXX_COIN}.`
    },
    ALREADY_PLAYING: {
      TITLE: 'Không Thể Xử Lý Lệnh',
      DESCRIPTION:
        'Bạn đang có một ván game đang diễn ra. Vui lòng hoàn thành ván hiện tại trước khi bắt đầu ván mới.'
    },
    GAME_NOT_FOUND: {
      TITLE: 'Không Thể Xử Lý Lệnh',
      DESCRIPTION: 'Không tìm thấy ván game của bạn. Vui lòng bắt đầu ván mới.'
    },
    INVALID_GAME_STATE: {
      TITLE: 'Không Thể Xử Lý Lệnh',
      DESCRIPTION: 'Hành động này không thể thực hiện ở trạng thái hiện tại của game.'
    },
    CANNOT_DOUBLE: {
      TITLE: 'Không Thể Xử Lý Lệnh',
      DESCRIPTION: (currentBalance, betAmount) =>
        `Bạn không đủ coin để nhân đôi cược.\nSố dư hiện tại: ${currentBalance.toLocaleString('vi-VN')} ${COIN_CONFIG.EMOJI_MIXX_COIN}\nCần thêm: ${betAmount.toLocaleString('vi-VN')} ${COIN_CONFIG.EMOJI_MIXX_COIN}.`
    },
    GAME_TIMEOUT: {
      TITLE: 'Hết Thời Gian',
      DESCRIPTION:
        'Bạn đã không thực hiện hành động trong thời gian quy định. Ván game đã kết thúc.'
    },
    SYSTEM_ERROR: {
      TITLE: 'Không Thể Xử Lý Yêu Cầu',
      DESCRIPTION: 'Đã xảy ra lỗi hệ thống, vui lòng thử lại sau.'
    },
    UNAUTHORIZED: {
      TITLE: 'Không Thể Xử Lý',
      DESCRIPTION: 'Chỉ người chơi của ván game này mới có thể thực hiện hành động này.'
    }
  },

  // Success messages - Format: ĐÃ + [verb] + [object]
  SUCCESS: {
    GAME_STARTED: {
      TITLE: '🎰 Ván Blackjack Đã Bắt Đầu',
      DESCRIPTION: 'Ván game đã được khởi tạo. Hãy chọn hành động của bạn.'
    },
    ACTION_SUCCESS: {
      TITLE: 'Đã Thực Hiện',
      DESCRIPTION: 'Hành động đã được xử lý thành công.'
    }
  },

  // Game state messages
  GAME_STATE: {
    PLAYER_TURN: {
      TITLE: '🎰 Blackjack Game - Lượt Của Bạn',
      DESCRIPTION: 'Hãy chọn một trong các hành động bên dưới.'
    },
    DEALER_TURN: {
      TITLE: '🎰 Blackjack Game - Lượt Nhà Cái',
      DESCRIPTION: 'Đang xử lý lượt của nhà cái...'
    },
    FINISHED: {
      TITLE: '🎰 Blackjack Game - Kết Quả',
      DESCRIPTION: 'Ván game đã kết thúc.'
    },
    FIELDS: {
      PLAYER_CARDS: 'Bài Của Bạn',
      PLAYER_CARDS_WITH_EMOJI: '🃏 Bài Của Bạn',
      DEALER_CARDS: 'Bài Nhà Cái',
      DEALER_CARDS_WITH_EMOJI: '🎰 Bài Nhà Cái',
      COIN_CHANGE: 'Tổng coin lời/lỗ',
      NEW_BALANCE: 'Số dư mới',
      BET_AMOUNT: '💰 Tiền Cược',
      BALANCE: '💳 Số Dư',
      STATUS: '📊 Trạng Thái',
      WAITING_ACTION: 'Đang chờ bạn chọn hành động'
    }
  },

  // Loading messages
  LOADING: {
    TITLE: '🎰 Đang Xử Lý...',
    HIT_DESCRIPTION: '🔄 Đang rút bài cho bạn...',
    STAND_DESCRIPTION: '🔄 Đang chuyển lượt cho nhà cái...',
    DOUBLE_DESCRIPTION: '🔄 Đang nhân đôi cược và rút bài...',
    WAIT_FIELD: '⏳ Vui lòng đợi',
    HIT_MESSAGE: 'Đang xử lý hành động của bạn...',
    STAND_MESSAGE: 'Nhà cái đang rút bài...',
    DOUBLE_MESSAGE: 'Đang xử lý hành động của bạn...'
  },

  // Result messages
  RESULT: {
    PLAYER_WIN: {
      TITLE: '🎉 Bạn Thắng!',
      DESCRIPTION: () => 'Bạn đã thắng!'
    },
    PLAYER_LOSE: {
      TITLE: '😢 Bạn Thua',
      DESCRIPTION: () => 'Bạn đã thua.'
    },
    PUSH: {
      TITLE: '🤝 Hòa',
      DESCRIPTION: () => 'Ván game hòa.'
    },
    PLAYER_BUST: {
      TITLE: '💥 Bạn Đã Quá 21',
      DESCRIPTION: () => 'Điểm của bạn vượt quá 21. Bạn đã thua.'
    },
    DEALER_BUST: {
      TITLE: '🎉 Nhà Cái Quá 21 - Bạn Thắng!',
      DESCRIPTION: () => 'Nhà cái đã quá 21. Bạn thắng!'
    },
    BLACKJACK: {
      TITLE: '🃏 Blackjack!',
      DESCRIPTION: () => 'Bạn có Blackjack!'
    },
    TWO_ACES: {
      TITLE: '🎉 Đôi A - Thắng Ngay!',
      DESCRIPTION: () => 'Bạn có đôi A! Thắng ngay với tỷ lệ x2!'
    },
    XI_BAN: {
      TITLE: '🎉 Xì Bàn - Thắng Ngay!',
      DESCRIPTION: () => 'Bạn có Xì Bàn (2 Át)! Thắng ngay với tỷ lệ x2!'
    },
    XI_LAT: {
      TITLE: '🃏 Xì Lát - Thắng Ngay!',
      DESCRIPTION: () => 'Bạn có Xì Lát (Át + 10/J/Q/K)! Thắng ngay với tỷ lệ x2!'
    },
    TWENTY_ONE: {
      TITLE: '🎉 21 Điểm - Thắng Ngay!',
      DESCRIPTION: () => 'Bạn có 21 điểm! Thắng ngay!'
    }
  },

  // Help messages
  HELP: {
    MAIN_TITLE: 'Hướng Dẫn Trò Chơi Xì Dách (Blackjack)',
    MAIN_DESCRIPTION: 'Xì Dách là trò chơi bài. Mục tiêu là có điểm gần 21 nhất mà không vượt quá.',

    SECTIONS: {
      COMMANDS: {
        NAME: 'Lệnh',
        VALUE:
          '`.blackjack <số tiền cược>` - Bắt đầu ván game mới\n' +
          '`.blackjackhelp` - Hiển thị hướng dẫn này'
      },
      RULES: {
        NAME: 'Quy Tắc Chơi',
        VALUE:
          '• Mỗi ván bắt đầu với 2 lá bài cho người chơi và nhà cái\n' +
          '• Nhà cái có 1 lá ngửa và 1 lá úp\n' +
          '• Người chơi có thể:\n' +
          '  - **Rút bài (HIT)**: Rút thêm 1 lá bài\n' +
          '  - **Giữ bài (STAND)**: Dừng lại, chuyển lượt cho nhà cái\n' +
          '  - **Nhân đôi cược (DOUBLE)**: Nhân đôi tiền cược, rút 1 lá và tự động dừng\n' +
          '• Nhà cái rút bài đến khi điểm > 15 (tức ≥ 16)\n' +
          '• Nếu điểm > 21 thì quá 21 (THUA)\n' +
          '• Nếu có 21 điểm (bất kỳ số lá) → Thắng ngay\n' +
          '• **Xì Bàn** (2 Át) → Thắng ngay x2 cược\n' +
          '• **Xì Lát** (Át + 10/J/Q/K = 21 với 2 lá) → Thắng ngay x2 cược'
      },
      SCORING: {
        NAME: 'Cách Tính Điểm',
        VALUE:
          '• Số (2-10): Giá trị số\n' +
          '• J, Q, K: 10 điểm\n' +
          '• **Át (A)**: Tính theo luật Xì Dách:\n' +
          '  - Át + 1 lá → Át = 11\n' +
          '  - Át + 2 lá → Át = 10 hoặc 1 (nếu > 21 thì = 1)\n' +
          '  - Từ 3 cây trở lên có 2 Át → Át luôn = 1\n' +
          '  - Át + 3 lá số → Át = 1\n' +
          '• **Xì Bàn**: 2 Át (thắng ngay x2 cược)\n' +
          '• **Xì Lát**: Át + 10/J/Q/K = 21 với 2 lá (thắng ngay x2 cược)'
      },
      RESULT_RULES: {
        NAME: 'Xét Kết Quả',
        VALUE:
          '• Cả người chơi và nhà cái đều > 21 → **HÒA**\n' +
          '• Người chơi và nhà cái bằng điểm → **HÒA**\n' +
          '• Người chơi ≤ 15 và nhà cái > 21 → **HÒA**\n' +
          '• Người chơi > nhà cái → **THẮNG**\n' +
          '• Nhà cái > người chơi → **THUA**'
      },
      PAYOUTS: {
        NAME: 'Tỷ Lệ Trả Thưởng',
        VALUE:
          `• **Xì Bàn** (2 Át): Thắng x2 cược (nhận 3× cược)\n` +
          `• **Xì Lát** (Át + 10/J/Q/K): Thắng x2 cược (nhận 3× cược)\n` +
          `• **21 điểm**: Thắng x1 cược (nhận 2× cược)\n` +
          `• **Thắng thường**: Thắng x1 cược (nhận 2× cược)\n` +
          `• **Thua**: Mất toàn bộ tiền cược\n` +
          `• **Hòa (Push)**: Hoàn lại tiền cược\n` +
          `• **Tối thiểu cược**: ${BLACKJACK_CONFIG.MIN_BET.toLocaleString('vi-VN')} ${COIN_CONFIG.EMOJI_MIXX_COIN}`
      }
    }
  }
};
