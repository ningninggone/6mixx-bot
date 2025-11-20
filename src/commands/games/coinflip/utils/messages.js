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
      title: 'Không Thể Xử Lý Lệnh',
      description: `Mặt cược không hợp lệ. Vui lòng chọn một trong các mặt sau:\n${FACES.matngua.name} ${FACES.matngua.emoji} (\`matngua\`, \`ngua\`)\n${FACES.matsap.name} ${FACES.matsap.emoji} (\`matsap\`, \`sap\`)`
    },
    MISSING_ARGUMENTS: {
      title: 'Không Thể Xử Lý Lệnh',
      description:
        'Vui lòng nhập mặt cược và số tiền.\nCú pháp: `.coinflip <matngua|ngua|matsap|sap> <số tiền>`'
    },
    INVALID_BET_AMOUNT: {
      title: 'Không Thể Xử Lý Lệnh',
      description: 'Số tiền cược phải là số nguyên dương hoặc "all".'
    },
    BET_TOO_SMALL: {
      title: 'Không Thể Xử Lý Lệnh',
      description: minBet =>
        `Số tiền cược tối thiểu là ${minBet.toLocaleString('vi-VN')} ${COIN_CONFIG.EMOJI_MIXX_COIN}.`
    },
    INSUFFICIENT_BALANCE: {
      title: 'Không Thể Xử Lý Lệnh',
      description: currentBalance =>
        `Bạn không đủ coin để đặt cược. Số dư hiện tại: ${currentBalance.toLocaleString('vi-VN')} ${COIN_CONFIG.EMOJI_MIXX_COIN}.`
    },
    ALREADY_PLAYING: {
      title: 'Không Thể Xử Lý Lệnh',
      description:
        'Bạn đang có một ván cược đang được xử lý. Vui lòng đợi kết quả trước khi đặt cược mới.'
    },
    SYSTEM_ERROR: {
      title: 'Không Thể Xử Lý Yêu Cầu',
      description: 'Đã xảy ra lỗi hệ thống, vui lòng thử lại sau.'
    }
  },

  // Success messages - Format: ĐÃ + [verb] + [object]
  SUCCESS: {
    CONFIRMATION: {
      title: 'Xác Nhận Đặt Cược Tung Đồng Xu',
      description: 'Vui lòng xác nhận đặt cược trước khi quay.',
      BET_FACE_FIELD: 'Mặt đã cược',
      TOTAL_BET_LABEL: 'Tổng cược',
      BALANCE_LABEL: 'Số dư hiện tại',
      BALANCE_AFTER_BET_LABEL: 'Số dư sau cược'
    },
    CANCELLED: {
      title: 'Đã Hủy',
      description: 'Bạn đã hủy đặt cược.'
    },
    GAME_FINAL: {
      title: 'Kết quả ván chơi',
      BET_FACE_FIELD: 'Mặt đã cược',
      RESULT_FIELD: 'Kết quả quay',
      CHANGE_FIELD: 'Thay đổi',
      NEW_BALANCE_FIELD: 'Số dư mới'
    }
  },

  // Info messages
  INFO: {
    FLIPPING: {
      title: 'Đang tung đồng xu...',
      RESULT_PLACEHOLDER: 'Đang tung đồng xu...',
      BET_FACE_FIELD: 'Mặt đã cược',
      RESULT_FIELD: 'Kết quả'
    },
    TIMEOUT: {
      title: 'Hết thời gian',
      description: 'Bạn đã không xác nhận đặt cược trong thời gian quy định.'
    },
    WIN: {
      title: 'Thắng',
      description: amount =>
        `Bạn đã đoán đúng! Bạn nhận được ${amount.toLocaleString('vi-VN')} ${COIN_CONFIG.EMOJI_MIXX_COIN}.`
    },
    LOSE: {
      title: 'Thua',
      description: amount =>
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
