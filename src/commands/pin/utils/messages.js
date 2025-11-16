/**
 * Pin Feature Messages
 * Centralized UI strings following feature development guidelines
 */

export const PIN_MESSAGES = {
  // Permission messages - Format: KHÔNG CÓ QUYỀN
  PERMISSIONS: {
    NO_PERMISSION: {
      TITLE: 'KHÔNG CÓ QUYỀN',
      DESCRIPTION: permissionName =>
        `Bạn không có quyền ${permissionName} để sử dụng lệnh này. Vui lòng thử lại hoặc liên hệ Quản Trị Viên.`
    }
  },

  // Error messages - Format: KHÔNG THỂ + [verb]
  ERRORS: {
    PERMISSION_DENIED: {
      TITLE: 'Không Thể Thực Hiện Lệnh',
      DESCRIPTION: 'Bạn không có quyền sử dụng lệnh này.'
    },
    INSUFFICIENT_PERMISSION: {
      TITLE: 'Không Đủ Quyền',
      DESCRIPTION:
        'Chỉ Quản trị viên mới có thể quản lý hệ thống ghim tự động. Vui lòng liên hệ Quản trị viên để được cấp quyền.'
    },
    MISSING_PERMISSIONS: {
      TITLE: 'Không Thể Thực Hiện',
      DESCRIPTION:
        'Bot cần các quyền: Quản Lý Tin Nhắn, Gửi Tin Nhắn và Xem Kênh. Vui lòng cấp quyền cho Bot và thử lại.'
    },
    MISSING_CONTENT: {
      TITLE: 'Không Thể Thiết Lập Ghim',
      DESCRIPTION: 'Cách dùng: `.pin <nội dung>` — Vui lòng nhập nội dung cần ghim cho kênh này.'
    },
    CONTENT_TOO_LONG: {
      TITLE: 'Không Thể Thiết Lập Ghim',
      DESCRIPTION: 'Nội dung cần ghim vượt quá giới hạn cho phép. Vui lòng rút gọn và thử lại.'
    },
    NOT_FOUND: {
      TITLE: 'Không Thể Tìm Thấy',
      DESCRIPTION: 'Kênh này hiện chưa được thiết lập ghim tự động.'
    },
    LOAD_FAILED: {
      TITLE: 'Không Thể Tải Danh Sách',
      DESCRIPTION: 'Đã xảy ra lỗi khi truy vấn danh sách ghim. Vui lòng thử lại sau.'
    },
    SYSTEM_ERROR: {
      TITLE: 'Không Thể Xử Lý Yêu Cầu',
      DESCRIPTION: 'Đã xảy ra lỗi hệ thống, vui lòng thử lại sau.'
    }
  },

  // Success messages - Format: ĐÃ + [verb] + [object]
  SUCCESS: {
    PIN_SET: {
      TITLE: 'Đã Thiết Lập Ghim',
      DESCRIPTION:
        'Đã thiết lập ghim tự động cho kênh này. Tin nhắn ghim sẽ luôn được cập nhật ở cuối kênh.'
    },
    PIN_UPDATED: {
      TITLE: 'Đã Cập Nhật Ghim',
      DESCRIPTION: 'Đã cập nhật nội dung ghim tự động cho kênh này.'
    },
    UNPINNED: {
      TITLE: 'Đã Xóa Ghim',
      DESCRIPTION: 'Đã xóa cấu hình ghim tự động của kênh này.'
    },
    STOPPED: {
      TITLE: 'Đã Tạm Dừng',
      DESCRIPTION: 'Đã tạm dừng việc cập nhật ghim tự động (không xóa tin nhắn hiện tại).'
    },
    STARTED: {
      TITLE: 'Đã Tiếp Tục',
      DESCRIPTION: 'Đã bật lại cập nhật ghim tự động cho kênh này.'
    },
    CLEARED_ALL: {
      TITLE: 'Đã Xóa Toàn Bộ Ghim',
      DESCRIPTION:
        'Toàn bộ cấu hình ghim trong máy chủ đã được xóa. (Các tin nhắn ghim hiện có đã được cố gắng xóa nếu còn tồn tại.)'
    }
  },

  // Warning messages
  WARNINGS: {
    NO_PINS_TO_CLEAR: {
      TITLE: 'Không Có Ghim Nào',
      DESCRIPTION: 'Hiện không có cấu hình ghim nào trong máy chủ để xóa.'
    }
  },

  // Info messages
  INFO: {
    LIST_TITLE: 'Danh Sách Ghim Tự Động Trong Máy Chủ',
    STATUS_RUNNING: 'Đang chạy',
    STATUS_STOPPED: 'Đang dừng',
    NO_PINS: 'Chưa có ghim nào.'
  },

  // Help messages
  HELP: {
    MAIN_TITLE: 'Hướng Dẫn Hệ Thống Ghim Tự Động',
    MAIN_DESCRIPTION:
      'Hệ thống ghim tự động sẽ giữ 1 tin nhắn ghim cho mỗi kênh. Sau mỗi tin nhắn mới, Bot sẽ chờ ~5s và gửi lại tin ghim để đảm bảo nằm ở cuối kênh.',

    SECTIONS: {
      SETUP: {
        NAME: 'Thiết Lập',
        VALUE:
          '`.pin <nội dung>` — Thiết lập/cập nhật nội dung ghim của kênh hiện tại\n' +
          '`.unpin` — Xóa cấu hình ghim của kênh hiện tại'
      },
      MANAGEMENT: {
        NAME: 'Quản Lý',
        VALUE:
          '`.pinstop` — Tạm dừng cập nhật ghim (không xóa tin nhắn hiện tại)\n' +
          '`.pinstart` — Bật lại cập nhật ghim\n' +
          '`.pinlist` — Xem danh sách ghim trong toàn máy chủ\n' +
          '`.pincancel` — Xóa toàn bộ cấu hình ghim trong máy chủ'
      },
      USAGE: {
        NAME: 'Cách Hoạt Động',
        VALUE:
          '1. Mỗi kênh chỉ có tối đa 1 ghim tự động\n' +
          '2. Sau mỗi tin nhắn mới (không phải lệnh), Bot chờ khoảng 5s rồi xoá tin ghim cũ và gửi lại để tin ghim luôn ở cuối kênh\n' +
          '3. `pinstop` dừng việc cập nhật (giữ nguyên tin hiện tại), `pinstart` bật lại'
      }
    }
  }
};
