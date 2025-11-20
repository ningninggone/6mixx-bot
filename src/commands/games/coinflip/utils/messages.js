/**
 * Coinflip Messages
 * All embed titles and descriptions for consistent messaging
 */

import { COIN_CONFIG } from '../../../coin/utils/config.js';
import { FACES } from './constants.js';

export const COINFLIP_MESSAGES = {
  // Error messages - Format: KHÔNG THỂ + [verb]
  ERRORS: {
    INVALID_FACE: {
      TITLE: 'Không Thể Xử Lý Lệnh',
      DESCRIPTION: `Mặt cược không hợp lệ. Vui lòng chọn một trong các mặt sau:\n${FACES.matngua.name} ${FACES.matngua.emoji} (\`matngua\`, \`ngua\`)\n${FACES.matsap.name} ${FACES.matsap.emoji} (\`matsap\`, \`sap\`)`
    },
    MISSING_ARGUMENTS: {
      TITLE: 'Không Thể Xử Lý Lệnh',
      DESCRIPTION:
        'Vui lòng nhập mặt cược và số tiền.\nCú pháp: `.coinflip <matngua|ngua|matsap|sap> <số tiền>`'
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
    CONFIRMATION: {
      TITLE: 'Xác Nhận Đặt Cược Coinflip',
      DESCRIPTION: 'Vui lòng xác nhận đặt cược trước khi quay.',
      BET_FACE_FIELD: 'Mặt đã cược',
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
      BET_FACE_FIELD: 'Mặt đã cược',
      RESULT_FIELD: 'Kết quả quay',
      CHANGE_FIELD: 'Thay đổi',
      NEW_BALANCE_FIELD: 'Số dư mới'
    }
  },

  // Info messages
  INFO: {
    FLIPPING: {
      TITLE: 'Đang quay...',
      RESULT_PLACEHOLDER: 'Đang quay...',
      BET_FACE_FIELD: 'Mặt đã cược',
      RESULT_FIELD: 'Kết quả'
    },
    TIMEOUT: {
      TITLE: 'Hết thời gian',
      DESCRIPTION: 'Bạn đã không xác nhận đặt cược trong thời gian quy định.'
    },
    WIN: {
      TITLE: 'Thắng',
      DESCRIPTION: amount =>
        `Bạn đã đoán đúng! Bạn nhận được ${amount.toLocaleString('vi-VN')} ${COIN_CONFIG.EMOJI_MIXX_COIN}.`
    },
    LOSE: {
      TITLE: 'Thua',
      DESCRIPTION: amount =>
        `Bạn đã đoán sai. Bạn mất ${amount.toLocaleString('vi-VN')} ${COIN_CONFIG.EMOJI_MIXX_COIN}.`
    }
  },

  // Help messages
  HELP: {
    MAIN_TITLE: 'Hướng Dẫn Trò Chơi Tung Đồng Xu',
    MAIN_DESCRIPTION:
      'Đặt cược coin vào một mặt (mặt ngửa hoặc mặt sấp) và chờ kết quả ngẫu nhiên!',

    SECTIONS: {
      USER_COMMANDS: {
        NAME: 'Lệnh Người Dùng',
        VALUE:
          '`.coinflip <matngua|ngua|matsap|sap> <số tiền>` (`cf`,`tung`, `xu`) - Đặt cược vào một mặt\n' +
          '`.coinfliphelp` - Hiển thị hướng dẫn này'
      },
      RULES: {
        NAME: 'Cách chơi',
        VALUE: minBet =>
          '**Các mặt cược:**\n' +
          `${FACES.matngua.name} ${FACES.matngua.emoji} (\`matngua\`, \`ngua\`)\n` +
          `${FACES.matsap.name} ${FACES.matsap.emoji} (\`matsap\`, \`sap\`)\n\n` +
          '**Cách đặt cược:**\n' +
          '• Đặt cược mặt ngửa: `.coinflip matngua 1000` hoặc `.coinflip ngua 1000`\n' +
          '• Đặt cược mặt sấp: `.coinflip matsap 5000` hoặc `.coinflip sap 5000`\n' +
          '• Cược tất cả: `.coinflip matngua all` hoặc `.coinflip ngua all`\n' +
          `• Tối thiểu: ${minBet.toLocaleString('vi-VN')} ${COIN_CONFIG.EMOJI_MIXX_COIN}\n\n` +
          '**Tỷ lệ thắng:**\n' +
          '• **Đoán đúng**: Thắng, nhận 2× tiền cược\n' +
          '• **Đoán sai**: Thua, mất tiền cược'
      }
    }
  }
};
