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
    }
  },

  // Result messages
  RESULT: {
    PLAYER_WIN: {
      TITLE: '🎉 Bạn Thắng!',
      DESCRIPTION: (betAmount, winnings) =>
        `Bạn đã thắng ${winnings.toLocaleString('vi-VN')} ${COIN_CONFIG.EMOJI_MIXX_COIN}!\n(Tiền cược: ${betAmount.toLocaleString('vi-VN')} ${COIN_CONFIG.EMOJI_MIXX_COIN} + Tiền thắng: ${winnings.toLocaleString('vi-VN')} ${COIN_CONFIG.EMOJI_MIXX_COIN})`
    },
    PLAYER_LOSE: {
      TITLE: '😢 Bạn Thua',
      DESCRIPTION: betAmount =>
        `Bạn đã thua ${betAmount.toLocaleString('vi-VN')} ${COIN_CONFIG.EMOJI_MIXX_COIN}.`
    },
    PUSH: {
      TITLE: '🤝 Hòa',
      DESCRIPTION: betAmount =>
        `Ván game hòa. Bạn nhận lại ${betAmount.toLocaleString('vi-VN')} ${COIN_CONFIG.EMOJI_MIXX_COIN}.`
    },
    PLAYER_BUST: {
      TITLE: '💥 Bạn Đã Quá 21',
      DESCRIPTION: betAmount =>
        `Điểm của bạn vượt quá 21. Bạn đã thua ${betAmount.toLocaleString('vi-VN')} ${COIN_CONFIG.EMOJI_MIXX_COIN}.`
    },
    DEALER_BUST: {
      TITLE: '🎉 Nhà Cái Quá 21 - Bạn Thắng!',
      DESCRIPTION: (betAmount, winnings) =>
        `Nhà cái đã quá 21. Bạn thắng ${winnings.toLocaleString('vi-VN')} ${COIN_CONFIG.EMOJI_MIXX_COIN}!`
    },
    BLACKJACK: {
      TITLE: '🃏 Blackjack!',
      DESCRIPTION: (betAmount, winnings) =>
        `Bạn có Blackjack! Thắng ${winnings.toLocaleString('vi-VN')} ${COIN_CONFIG.EMOJI_MIXX_COIN}!`
    },
    TWO_ACES: {
      TITLE: '🎉 Đôi A - Thắng Ngay!',
      DESCRIPTION: (betAmount, winnings) =>
        `Bạn có đôi A! Thắng ngay với tỷ lệ x2! Nhận ${winnings.toLocaleString('vi-VN')} ${COIN_CONFIG.EMOJI_MIXX_COIN}!`
    },
    XI_BAN: {
      TITLE: '🎉 Xì Bàn - Thắng Ngay!',
      DESCRIPTION: (betAmount, winnings) =>
        `Bạn có Xì Bàn (2 Át)! Thắng ngay với tỷ lệ x2! Nhận ${winnings.toLocaleString('vi-VN')} ${COIN_CONFIG.EMOJI_MIXX_COIN}!`
    },
    XI_LAT: {
      TITLE: '🃏 Xì Lát - Thắng Ngay!',
      DESCRIPTION: (betAmount, winnings) =>
        `Bạn có Xì Lát (Át + 10/J/Q/K)! Thắng ngay với tỷ lệ x2! Nhận ${winnings.toLocaleString('vi-VN')} ${COIN_CONFIG.EMOJI_MIXX_COIN}!`
    },
    TWENTY_ONE: {
      TITLE: '🎉 21 Điểm - Thắng Ngay!',
      DESCRIPTION: (betAmount, winnings) =>
        `Bạn có 21 điểm! Thắng ngay! Nhận ${winnings.toLocaleString('vi-VN')} ${COIN_CONFIG.EMOJI_MIXX_COIN}!`
    }
  },

  // Help messages
  HELP: {
    MAIN_TITLE: 'Hướng Dẫn Trò Chơi Blackjack',
    MAIN_DESCRIPTION:
      'Blackjack là trò chơi bài đơn giản. Mục tiêu là có điểm gần 21 nhất mà không vượt quá.',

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
          '  - **Rút bài**: Rút thêm 1 lá bài\n' +
          '  - **Giữ bài**: Dừng lại, chuyển lượt cho nhà cái\n' +
          '  - **DOUBLE**: Nhân đôi tiền cược, rút 1 lá và tự động dừng\n' +
          '• Nhà cái rút bài đến khi điểm ≥ 15\n' +
          '• Nếu điểm > 21 thì THUA'
      },
      SCORING: {
        NAME: 'Cách Tính Điểm',
        VALUE:
          '• Số (2-10): Giá trị số\n' +
          '• J, Q, K: 10 điểm\n' +
          '• A: 1 hoặc 11 điểm (tự động chọn giá trị tốt nhất)\n' +
          '• Blackjack: 21 điểm với 2 lá bài'
      },
      PAYOUTS: {
        NAME: 'Tỷ Lệ Trả Thưởng',
        VALUE:
          `• **Thắng thường**: Nhận 2× tiền cược (1× cược + 1× lời)\n` +
          `• **Thua**: Mất toàn bộ tiền cược\n` +
          `• **Hòa (Push)**: Hoàn lại tiền cược\n` +
          `• **Tối thiểu cược**: ${BLACKJACK_CONFIG.MIN_BET.toLocaleString('vi-VN')} ${COIN_CONFIG.EMOJI_MIXX_COIN}`
      }
    }
  }
};
