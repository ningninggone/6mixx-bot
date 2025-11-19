/**
 * Centralized messages for TempVoice System
 * All embed messages organized by categories
 */

export const TV_MESSAGES = {
  // ============================================
  // PERMISSION MESSAGES
  // ============================================
  PERMISSIONS: {
    NO_PERMISSION: {
      TITLE: 'KHÔNG CÓ QUYỀN',
      DESCRIPTION: permissionName =>
        `Bạn không có quyền ${permissionName} để sử dụng lệnh này. Vui lòng thử lại hoặc liên hệ Quản Trị Viên.`
    }
  },

  // ============================================
  // ERROR MESSAGES
  // ============================================
  ERRORS: {
    INVALID_CHANNEL: {
      title: 'KÊNH KHÔNG HỢP LỆ',
      description: 'Vui lòng cung cấp kênh hợp lệ.'
    },
    INVALID_CATEGORY: {
      title: 'DANH MỤC KHÔNG HỢP LỆ',
      description: 'Vui lòng cung cấp danh mục hợp lệ.'
    },
    NOT_OWNER: {
      title: 'KHÔNG PHẢI CHỦ PHÒNG',
      description: 'Chỉ chủ phòng mới có thể cài đặt temp voice của mình.'
    },
    NOT_IN_VOICE: {
      title: 'CHƯA Ở TRONG KÊNH THOẠI',
      description: 'Bạn cần đang ở trong kênh thoại của mình để dùng lệnh này.'
    },
    LOAD_FAILED: {
      title: 'KHÔNG THỂ TẢI',
      description: 'Đã xảy ra lỗi. Vui lòng thử lại sau.'
    }
  },

  // ============================================
  // WARNING MESSAGES
  // ============================================
  WARNINGS: {
    MISSING_ARGS: {
      title: 'THIẾU THÔNG TIN',
      description: 'Vui lòng cung cấp đủ tham số cho lệnh.'
    },
    INVALID_LIMIT: {
      title: 'GIỚI HẠN KHÔNG HỢP LỆ',
      description: 'Giới hạn người tham gia phải nằm trong khoảng 0..99.'
    },
    NOTHING_TO_UPDATE: {
      title: 'KHÔNG CÓ GÌ THAY ĐỔI',
      description: 'Cấu hình hiện tại đã giống như yêu cầu.'
    }
  },

  // ============================================
  // SUCCESS MESSAGES
  // ============================================
  SUCCESS: {
    SETUP_DONE: {
      title: 'THIẾT LẬP THÀNH CÔNG',
      description: 'Đã lưu kênh tạo phòng và danh mục chứa phòng tạm thời cho máy chủ.'
    },
    RENAMED: {
      title: 'ĐÃ ĐỔI TÊN PHÒNG',
      description: 'Tên phòng đã được cập nhật.'
    },
    LIMIT_SET: {
      title: 'ĐÃ CẬP NHẬT GIỚI HẠN',
      description: 'Giới hạn người tham gia đã được cập nhật.'
    },
    LOCKED: {
      title: 'ĐÃ KHÓA PHÒNG',
      description: 'Phòng đã được khóa. Chỉ chủ phòng và danh sách được phép vào có thể tham gia.'
    },
    UNLOCKED: {
      title: 'ĐÃ MỞ KHÓA PHÒNG',
      description: 'Phòng đã được mở khóa (công khai).'
    },
    TRUST_ADDED: {
      title: 'ĐÃ THÊM ĐƯỢC PHÉP VÀO',
      description: 'Đã cho phép đối tượng được tham gia phòng khi khóa.'
    },
    TRUST_REMOVED: {
      title: 'ĐÃ GỠ ĐƯỢC PHÉP VÀO',
      description: 'Đã gỡ quyền tham gia của đối tượng.'
    },
    RESET_DONE: {
      title: 'ĐÃ RESET PHÒNG',
      description: 'Phòng đã được đưa về mặc định (công khai, xóa được phép vào, tên mới).'
    }
  },

  // ============================================
  // INFO MESSAGES
  // ============================================
  INFO: {
    HELP_TITLE: 'HỆ THỐNG KÊNH THOẠI TẠM THỜI'
  },

  // ============================================
  // HELP MESSAGES
  // ============================================
  HELP: {
    MAIN_TITLE: 'Hướng Dẫn Hệ Thống Kênh Thoại Tạm Thời',
    SECTIONS: {
      ADMIN_COMMANDS: {
        NAME: 'Lệnh Quản Trị',
        VALUE: commands =>
          commands
            .map(cmd => {
              if (cmd === 'voicesetup')
                return '`.voicesetup <category_id>` — Thiết lập danh mục chứa temp voice và tạo kênh "Ấn Để Tạo Phòng"';
              return `\`.${cmd}\``;
            })
            .join('\n')
      },
      USER_COMMANDS: {
        NAME: 'Lệnh Người Dùng',
        VALUE: () =>
          '1. `.voicerename <tên>` (`voicename`) — Đổi tên kênh\n' +
          '2. `.voicelimit <số>` — Giới hạn người (0..99)\n' +
          '3. `.voicelock` / `.voiceunlock` — Khóa/Mở khóa kênh\n' +
          '4. `.voicetrust <@người/@role...>` — Cho phép tham gia khi kênh bị khóa\n' +
          '5. `.voiceuntrust <@người/@role...>` — Gỡ quyền tham gia khi kênh bị khóa\n' +
          '6. `.voiceinfo` — Xem thông tin kênh\n' +
          '7. `.voicereset` — Đặt lại các cài đặt kênh của bạn về mặc định'
      },
      RULES: {
        NAME: 'Cách hoạt động',
        VALUE:
          '1. Thành viên nhấn vào kênh "Ấn Để Tạo kênh" để tạo kênh riêng\n' +
          '2. Khi kênh không còn người sẽ tự xóa\n' +
          '3. Khi khóa, danh sách được phép vào (người dùng/vai trò) vẫn có thể tham gia'
      }
    }
  }
};
