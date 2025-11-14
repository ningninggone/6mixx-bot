/**
 * Centralized messages cho Channel Auto Pin System
 * Re-exported from feature utils for backward compatibility
 * @deprecated Import from 'commands/pin' instead
 */

import { PIN_MESSAGES as FEATURE_PIN_MESSAGES } from '../commands/pin/utils/messages.js';

export const PIN_MESSAGES = FEATURE_PIN_MESSAGES;

// Old structure kept for reference (but using new exports above)
const _OLD_PIN_MESSAGES = {
  ERRORS: {
    INSUFFICIENT_PERMISSION: {
      title: 'KHÔNG ĐỦ QUYỀN',
      description:
        'Chỉ Quản trị viên mới có thể quản lý hệ thống ghim tự động. Vui lòng liên hệ Quản trị viên để được cấp quyền.'
    },
    MISSING_PERMISSIONS: {
      title: 'THIẾU QUYỀN',
      description:
        'Bot cần các quyền: Quản Lý Tin Nhắn, Gửi Tin Nhắn và Xem Kênh. Vui lòng cấp quyền cho Bot và thử lại.'
    },
    MISSING_CONTENT: {
      title: 'THIẾU NỘI DUNG',
      description: 'Cách dùng: `.pin <nội dung>` — Vui lòng nhập nội dung cần ghim cho kênh này.'
    },
    CONTENT_TOO_LONG: {
      title: 'NỘI DUNG QUÁ DÀI',
      description: 'Nội dung cần ghim vượt quá giới hạn cho phép. Vui lòng rút gọn và thử lại.'
    },
    NOT_FOUND: {
      title: 'KHÔNG CÓ GHIM NÀO',
      description: 'Kênh này hiện chưa được thiết lập ghim tự động.'
    },
    LOAD_FAILED: {
      title: 'KHÔNG THỂ TẢI DANH SÁCH',
      description: 'Đã xảy ra lỗi khi truy vấn danh sách ghim. Vui lòng thử lại sau.'
    }
  },

  SUCCESS: {
    PIN_SET: {
      title: 'ĐÃ THIẾT LẬP GHIM',
      description:
        'Đã thiết lập ghim tự động cho kênh này. Tin nhắn ghim sẽ luôn được cập nhật ở cuối kênh.'
    },
    PIN_UPDATED: {
      title: 'ĐÃ CẬP NHẬT GHIM',
      description: 'Đã cập nhật nội dung ghim tự động cho kênh này.'
    },
    UNPINNED: {
      title: 'ĐÃ XÓA GHIM',
      description: 'Đã xóa cấu hình ghim tự động của kênh này.'
    },
    STOPPED: {
      title: 'ĐÃ TẠM DỪNG',
      description: 'Đã tạm dừng việc cập nhật ghim tự động (không xóa tin nhắn hiện tại).'
    },
    STARTED: {
      title: 'ĐÃ TIẾP TỤC',
      description: 'Đã bật lại cập nhật ghim tự động cho kênh này.'
    },
    CLEARED_ALL: {
      title: 'ĐÃ XÓA TOÀN BỘ GHIM',
      description:
        'Toàn bộ cấu hình ghim trong máy chủ đã được xóa. (Các tin nhắn ghim hiện có đã được cố gắng xóa nếu còn tồn tại.)'
    }
  },

  INFO: {
    LIST_TITLE: 'DANH SÁCH GHIM TỰ ĐỘNG TRONG MÁY CHỦ',
    STATUS_RUNNING: 'Đang chạy',
    STATUS_STOPPED: 'Đang dừng'
  },

  WARNINGS: {
    NO_PINS_TO_CLEAR: {
      title: 'KHÔNG CÓ GHIM NÀO',
      description: 'Hiện không có cấu hình ghim nào trong máy chủ để xóa.'
    }
  },

  HELP: {
    MAIN_TITLE: 'HƯỚNG DẪN HỆ THỐNG GHIM TỰ ĐỘNG',
    MAIN_DESCRIPTION:
      'Hệ thống ghim tự động sẽ giữ 1 tin nhắn ghim cho mỗi kênh. Sau mỗi tin nhắn mới, Bot sẽ chờ ~5s và gửi lại tin ghim để đảm bảo nằm ở cuối kênh.',
    SECTIONS: {
      SETUP: {
        NAME: 'THIẾT LẬP',
        VALUE:
          '`.pin <nội dung>` — Thiết lập/cập nhật nội dung ghim của kênh hiện tại\n' +
          '`.unpin` — Xóa cấu hình ghim của kênh hiện tại'
      },
      MANAGEMENT: {
        NAME: 'QUẢN LÝ',
        VALUE:
          '`.pinstop` — Tạm dừng cập nhật ghim (không xóa tin nhắn hiện tại)\n' +
          '`.pinstart` — Bật lại cập nhật ghim\n' +
          '`.pinlist` — Xem danh sách ghim trong toàn máy chủ'
      },
      USAGE: {
        NAME: 'CÁCH HOẠT ĐỘNG',
        VALUE:
          '1. Mỗi kênh chỉ có tối đa 1 ghim tự động\n' +
          '2. Sau mỗi tin nhắn mới (không phải lệnh), Bot chờ khoảng 5s rồi xoá tin ghim cũ và gửi lại để tin ghim luôn ở cuối kênh\n' +
          '3. `pinstop` dừng việc cập nhật (giữ nguyên tin hiện tại), `pinstart` bật lại'
      }
    }
  }
};

// Export the new messages for backward compatibility
// The actual messages are imported from the feature utils above
