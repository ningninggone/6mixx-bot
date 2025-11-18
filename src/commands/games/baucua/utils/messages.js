/**
 * Baucua Messages
 * All embed titles and descriptions for consistent messaging
 */

import { COIN_CONFIG } from '../../../coin/utils/config.js';
import { FACE_EMOJIS, FACE_NAMES, VALID_FACES } from './constants.js';

export const BAUCUA_MESSAGES = {
  // Error messages - Format: KHÔNG THỂ + [verb]
  ERRORS: {
    INVALID_FACE: {
      TITLE: 'Không Thể Xử Lý Lệnh',
      DESCRIPTION: `Mặt cược không hợp lệ. Vui lòng chọn một trong các mặt sau:\n${VALID_FACES.map(face => `- ${FACE_NAMES[face]} ${FACE_EMOJIS[face]}`).join('\n')}`
    },
    MISSING_ARGUMENTS: {
      TITLE: 'Không Thể Xử Lý Lệnh',
      DESCRIPTION: 'Vui lòng nhập mặt cược và số tiền.\nCú pháp: `.baucua <mặt> <số tiền|all>`'
    },
    INVALID_BET_AMOUNT: {
      TITLE: 'Không Thể Xử Lý Lệnh',
      DESCRIPTION: 'Số tiền cược phải là số nguyên dương hoặc "all".'
    },
    BET_TOO_SMALL: {
      TITLE: 'Không Thể Xử Lý Lệnh',
      DESCRIPTION: minBet =>
        `Số tiền cược tối thiểu là ${minBet.toLocaleString('vi-VN')} ${COIN_CONFIG.EMOJI_MIXX_COIN}.`
    },
    INSUFFICIENT_BALANCE: {
      TITLE: 'Không Thể Xử Lý Lệnh',
      DESCRIPTION: currentBalance =>
        `Bạn không đủ coin để đặt cược. Số dư hiện tại: ${currentBalance.toLocaleString('vi-VN')} ${COIN_CONFIG.EMOJI_MIXX_COIN}.`
    },
    ALREADY_PLAYING: {
      TITLE: 'Không Thể Xử Lý Lệnh',
      DESCRIPTION:
        'Bạn đang có một ván cược đang được xử lý. Vui lòng đợi kết quả trước khi đặt cược mới.'
    },
    SYSTEM_ERROR: {
      TITLE: 'Không Thể Xử Lý Yêu Cầu',
      DESCRIPTION: 'Đã xảy ra lỗi hệ thống, vui lòng thử lại sau.'
    }
  },

  // Success messages - Format: ĐÃ + [verb] + [object]
  SUCCESS: {
    GAME_RESULT: {
      TITLE: 'Kết Quả Bầu Cua',
      BET_FACE_FIELD: 'Mặt đã cược',
      BET_AMOUNT_FIELD: 'Số tiền cược',
      RESULT_FIELD: 'Kết quả',
      WIN_LOSS_FIELD: 'Thắng/Thua',
      COIN_CHANGE_FIELD: 'Coin lời/lỗ',
      CURRENT_BALANCE_FIELD: 'Tổng coin hiện tại'
    }
  },

  // Info messages
  INFO: {
    WIN: {
      TITLE: 'Thắng',
      DESCRIPTION: (count, amount) =>
        `Mặt bạn chọn xuất hiện **${count} lần**! Bạn nhận được ${amount.toLocaleString('vi-VN')} ${COIN_CONFIG.EMOJI_MIXX_COIN}.`
    },
    LOSE: {
      TITLE: 'Thua',
      DESCRIPTION: amount =>
        `Mặt bạn chọn không xuất hiện. Bạn mất ${amount.toLocaleString('vi-VN')} ${COIN_CONFIG.EMOJI_MIXX_COIN}.`
    }
  },

  // Help messages
  HELP: {
    MAIN_TITLE: 'Hướng Dẫn Trò Chơi Bầu Cua',
    MAIN_DESCRIPTION: 'Đặt cược coin vào một trong 6 mặt và chờ kết quả ngẫu nhiên!',

    SECTIONS: {
      COMMANDS: {
        NAME: 'Lệnh',
        VALUE:
          '`.baucua <mặt> <số tiền|all>` - Đặt cược vào một mặt\n' +
          '`.baucuahelp` - Hiển thị hướng dẫn này'
      },
      FACES: {
        NAME: 'Các mặt có thể cược',
        VALUE: VALID_FACES.map(
          face => `${FACE_NAMES[face]} ${FACE_EMOJIS[face]} (\`${face}\`)`
        ).join('\n')
      },
      BETTING: {
        NAME: 'Cách đặt cược',
        VALUE: minBet =>
          '• Nhập số tiền cụ thể: `.baucua cua 1000`\n' +
          '• Cược tất cả: `.baucua bau all`\n' +
          `• Tối thiểu: ${minBet.toLocaleString('vi-VN')} ${COIN_CONFIG.EMOJI_MIXX_COIN}`
      },
      REWARDS: {
        NAME: 'Tỷ lệ thắng',
        VALUE:
          '• **0 lần xuất hiện**: Thua, mất tiền cược\n' +
          '• **1 lần xuất hiện**: Thắng, giữ tiền cược + nhận thêm 1× tiền cược\n' +
          '• **2 lần xuất hiện**: Thắng, giữ tiền cược + nhận thêm 2× tiền cược\n' +
          '• **3 lần xuất hiện**: Thắng, giữ tiền cược + nhận thêm 3× tiền cược'
      }
    }
  }
};
