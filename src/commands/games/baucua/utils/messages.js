/**
 * Baucua Messages
 * All embed titles and descriptions for consistent messaging
 */

import { COIN_CONFIG } from '../../../coin/utils/config.js';
import { FACES, VALID_FACES } from './constants.js';

export const BAUCUA_MESSAGES = {
  // Error messages - Format: KHÔNG THỂ + [verb]
  ERRORS: {
    INVALID_FACE: {
      TITLE: 'Không Thể Xử Lý Lệnh',
      DESCRIPTION: `Mặt cược không hợp lệ. Vui lòng chọn một trong các mặt sau:\n${VALID_FACES.map(face => `- ${FACES[face].name} ${FACES[face].emoji}`).join('\n')}`
    },
    MISSING_ARGUMENTS: {
      TITLE: 'Không Thể Xử Lý Lệnh',
      DESCRIPTION:
        'Vui lòng nhập mặt cược và số tiền.\nCú pháp: `.baucua <mặt1> <số tiền1> [mặt2] [số tiền2] ...`'
    },
    INVALID_FORMAT: {
      TITLE: 'Không Thể Xử Lý Lệnh',
      DESCRIPTION:
        'Định dạng không hợp lệ. Số lượng tham số phải là số chẵn (mặt + số tiền).\nCú pháp: `.baucua <mặt1> <số tiền1> [mặt2] [số tiền2] ...`'
    },
    DUPLICATE_FACE: {
      TITLE: 'Không Thể Xử Lý Lệnh',
      DESCRIPTION: face =>
        `Bạn không thể đặt cược cùng một mặt nhiều lần. Mặt "${face}" đã được sử dụng.`
    },
    ALL_SINGLE_FACE_ONLY: {
      TITLE: 'Không Thể Xử Lý Lệnh',
      DESCRIPTION:
        'Khi sử dụng "all", bạn chỉ có thể đặt cược vào một mặt duy nhất.\nCú pháp: `.baucua <mặt> all`'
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
      CURRENT_BALANCE_FIELD: 'Số dư hiện tại'
    },
    CONFIRMATION: {
      TITLE: 'Xác Nhận Đặt Cược Bầu Cua',
      DESCRIPTION: 'Vui lòng xác nhận đặt cược trước khi quay.',
      TOTAL_BET_FIELD: 'Tổng số tiền cược',
      BET_DETAILS_FIELD: 'Chi tiết cược',
      BET_FACES_FIELD: 'Các mặt đã cược',
      TOTAL_BET_LABEL: 'Tổng cược',
      BALANCE_LABEL: 'Số dư hiện tại',
      BALANCE_AFTER_BET_LABEL: 'Số dư sau cược'
    },
    CANCELLED: {
      TITLE: 'Đã Hủy',
      DESCRIPTION: 'Bạn đã hủy đặt cược.'
    },
    GAME_FINAL: {
      TITLE: 'Kết quả ván chơi',
      BET_FACES_FIELD: 'Các mặt đặt cược',
      ROLLING_RESULT_FIELD: 'Kết quả quay',
      DETAILS_FIELD: 'Chi tiết',
      CHANGE_FIELD: 'Thay đổi',
      NEW_BALANCE_FIELD: 'Số dư mới',
      NO_BETS_TEXT: 'Không có cược nào'
    }
  },

  // Info messages
  INFO: {
    ROLLING: {
      TITLE: 'Đang quay...',
      RESULT_PLACEHOLDER: 'Đang quay...',
      BET_FACES_FIELD: 'Các mặt đặt cược',
      RESULT_FIELD: 'Kết quả'
    },
    TIMEOUT: {
      TITLE: 'Hết thời gian',
      DESCRIPTION: 'Bạn đã không xác nhận đặt cược trong thời gian quy định.'
    },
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
          '`.baucua <mặt1> <số tiền1> [mặt2] [số tiền2] ...` - Đặt cược vào một hoặc nhiều mặt (tối đa 6 mặt)\n' +
          '`.baucuahelp` - Hiển thị hướng dẫn này'
      },
      FACES: {
        NAME: 'Các mặt có thể cược',
        VALUE: VALID_FACES.map(
          face => `${FACES[face].name} ${FACES[face].emoji} (\`${face}\`)`
        ).join('\n')
      },
      BETTING: {
        NAME: 'Cách đặt cược',
        VALUE: minBet =>
          '• Đặt cược một mặt: `.baucua cua 1000`\n' +
          '• Đặt cược nhiều mặt: `.baucua tom 10000 bau 20000 ca 10000`\n' +
          '• Cược tất cả cho một mặt: `.baucua bau all`\n' +
          `• Tối thiểu mỗi mặt: ${minBet.toLocaleString('vi-VN')} ${COIN_CONFIG.EMOJI_MIXX_COIN}\n` +
          '• Tối đa 6 mặt cùng lúc\n' +
          '• Sau khi đặt cược, bạn cần xác nhận trước khi quay'
      },
      REWARDS: {
        NAME: 'Tỷ lệ thắng',
        VALUE:
          '• **0 lần xuất hiện**: Thua, mất tiền cược\n' +
          '• **1 lần xuất hiện**: Thắng, nhận 1× tiền cược\n' +
          '• **2 lần xuất hiện**: Thắng, nhận 2× tiền cược\n' +
          '• **3 lần xuất hiện**: Thắng, nhận 3× tiền cược'
      }
    }
  }
};
