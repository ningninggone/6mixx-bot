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
      title: 'Không có quyền',
      description: permissionName =>
        `Bạn không có quyền ${permissionName} để sử dụng lệnh này. Vui lòng thử lại hoặc liên hệ Quản Trị Viên.`
    }
  },

  // ============================================
  // ERROR MESSAGES
  // ============================================
  ERRORS: {
    INVALID_CHANNEL: {
      title: 'Kênh không hợp lệ',
      description: 'Vui lòng cung cấp kênh hợp lệ.'
    },
    INVALID_CATEGORY: {
      title: 'Danh mục không hợp lệ',
      description: 'Vui lòng cung cấp danh mục hợp lệ.'
    },
    NOT_OWNER: {
      title: 'Không phải chủ phòng',
      description: 'Chỉ chủ phòng mới có thể cài đặt temp voice của mình.'
    },
    NOT_IN_VOICE: {
      title: 'Chưa ở trong kênh thoại',
      description: 'Bạn cần đang ở trong kênh thoại của mình để dùng lệnh này.'
    },
    LOAD_FAILED: {
      title: 'Không thể tải',
      description: 'Đã xảy ra lỗi. Vui lòng thử lại sau.'
    }
  },

  // ============================================
  // WARNING MESSAGES
  // ============================================
  WARNINGS: {
    MISSING_ARGS: {
      title: 'Thiếu thông tin',
      description: 'Vui lòng cung cấp đủ tham số cho lệnh.'
    },
    INVALID_LIMIT: {
      title: 'Giới hạn không hợp lệ',
      description: 'Giới hạn người tham gia phải nằm trong khoảng 0..99.'
    },
    NOTHING_TO_UPDATE: {
      title: 'Không có gì thay đổi',
      description: 'Cấu hình hiện tại đã giống như yêu cầu.'
    }
  },

  // ============================================
  // SUCCESS MESSAGES
  // ============================================
  SUCCESS: {
    SETUP_DONE: {
      title: 'Thiết lập thành công',
      description: 'Đã lưu kênh tạo phòng và danh mục chứa phòng tạm thời cho máy chủ.'
    },
    RENAMED: {
      title: 'Đã đổi tên phòng',
      description: 'Tên phòng đã được cập nhật.'
    },
    LIMIT_SET: {
      title: 'Đã cập nhật giới hạn',
      description: 'Giới hạn người tham gia đã được cập nhật.'
    },
    LOCKED: {
      title: 'Đã khóa phòng',
      description: 'Phòng đã được khóa. Chỉ chủ phòng và danh sách được phép vào có thể tham gia.'
    },
    UNLOCKED: {
      title: 'Đã mở khóa phòng',
      description: 'Phòng đã được mở khóa (công khai).'
    },
    TRUST_ADDED: {
      title: 'Đã thêm được phép vào',
      description: 'Đã cho phép đối tượng được tham gia phòng khi khóa.'
    },
    TRUST_REMOVED: {
      title: 'Đã gỡ được phép vào',
      description: 'Đã gỡ quyền tham gia của đối tượng.'
    },
    RESET_DONE: {
      title: 'Đã reset phòng',
      description: 'Phòng đã được đưa về mặc định (công khai, xóa được phép vào, tên mới).'
    }
  },

  // ============================================
  // INFO MESSAGES
  // ============================================
  INFO: {
    HELP_TITLE: 'Hệ thống kênh thoại tạm thời'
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
