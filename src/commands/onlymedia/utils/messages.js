/**
 * Centralized messages cho OnlyMedia System
 * Tổ chức tất cả embed messages, button labels theo categories
 */

export const ONLYMEDIA_MESSAGES = {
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
    INSUFFICIENT_PERMISSION: {
      title: 'Không đủ quyền',
      description:
        'Chỉ Quản trị viên mới có thể thiết lập hệ thống chỉ được nhắn kèm ảnh/video. Vui lòng liên hệ Quản trị viên để được cấp quyền.'
    },

    NOT_FOUND_CHANNEL: {
      title: 'Không tìm thấy kênh',
      description: channelId =>
        `Không tìm thấy kênh <#${channelId}>. Vui lòng kiểm tra lại và đảm bảo bot có quyền truy cập.`
    },

    INVALID_CHANNEL_TYPE: {
      title: 'Loại kênh không hợp lệ',
      description:
        'Kênh phải là kênh văn bản hoặc kênh thông báo. Vui lòng chọn đúng loại kênh và thử lại.'
    },

    MISSING_PERMISSIONS: {
      title: 'Thiếu quyền',
      description:
        'Bot cần các quyền: Quản Lý Tin Nhắn, Gửi Tin Nhắn và Xem Kênh. Vui lòng cấp quyền cho bot và thử lại.'
    },

    CANNOT_SETUP: {
      title: 'Không thể thiết lập hệ thống',
      description:
        'Đã xảy ra lỗi khi thiết lập hệ thống chỉ được nhắn kèm ảnh/video. Vui lòng thử lại sau hoặc liên hệ Quản trị viên nếu lỗi vẫn tiếp tục.'
    },

    CANNOT_LOAD_LIST: {
      title: 'Không thể tải danh sách',
      description:
        'Đã xảy ra lỗi khi truy vấn danh sách kênh. Vui lòng thử lại sau hoặc liên hệ Quản trị viên nếu lỗi vẫn tiếp tục.'
    }
  },

  // ============================================
  // WARNING MESSAGES
  // ============================================
  WARNINGS: {
    MISSING_MEDIA: {
      title: 'Chỉ được nhắn kèm media',
      description:
        'Kênh này chỉ cho phép gửi tin nhắn kèm ảnh hoặc video. Tin nhắn của bạn đã bị xóa.'
    },

    INVALID_SUBCOMMAND: {
      title: 'Lệnh phụ không hợp lệ',
      description:
        'Chỉ hỗ trợ các lệnh phụ: `add` hoặc `remove`. Vui lòng kiểm tra lại cú pháp lệnh.'
    },

    MISSING_ARGS: {
      title: 'Thiếu thông tin',
      description:
        'Cần cung cấp các kênh để thêm hoặc xóa khỏi danh sách kênh chỉ được nhắn kèm ảnh/video.'
    },

    NO_CHANNELS: {
      title: 'Chưa có kênh nào',
      description:
        'Chưa có kênh nào được thiết lập cho hệ thống chỉ được nhắn kèm ảnh/video. Hãy bắt đầu thêm kênh đầu tiên.'
    },

    CHANNEL_NOT_IN_LIST: {
      title: 'Kênh không trong danh sách',
      description:
        'Kênh này chưa được thêm vào danh sách kênh chỉ được nhắn kèm ảnh/video. Vui lòng kiểm tra lại.'
    }
  },

  // ============================================
  // SUCCESS MESSAGES
  // ============================================
  SUCCESS: {
    ADDED_CHANNELS: {
      title: 'Đã thêm kênh thành công',
      description:
        'Đã thêm các kênh vào danh sách kênh chỉ được nhắn kèm ảnh/video. Các tin nhắn không kèm ảnh/video sẽ tự động bị xóa.'
    },

    REMOVED_CHANNELS: {
      title: 'Đã xóa kênh thành công',
      description:
        'Đã xóa các kênh khỏi danh sách kênh chỉ được nhắn kèm ảnh/video. Kênh này giờ cho phép gửi tin nhắn text thông thường.'
    }
  },

  // ============================================
  // INFO MESSAGES
  // ============================================
  INFO: {
    LIST_TITLE: 'Danh sách kênh chỉ được nhắn kèm ảnh/video'
  },

  // ============================================
  // HELP MESSAGES
  // ============================================
  HELP: {
    MAIN_TITLE: 'Hướng Dẫn Hệ Thống Chỉ Được Nhắn Kèm Ảnh/Video',

    SECTIONS: {
      ADMIN_COMMANDS: {
        NAME: 'Lệnh Quản Trị',
        VALUE: commands =>
          commands
            .map(cmd => {
              if (cmd === 'onlymedia')
                return '`.onlymedia add <#kênh1> <#kênh2>` — Thêm kênh vào danh sách kênh chỉ được nhắn kèm ảnh/video\n`.onlymedia remove <#kênh1> <#kênh2>` — Xóa kênh khỏi danh sách';
              if (cmd === 'onlymedialist')
                return '`.onlymedialist` — Xem danh sách các kênh đang áp dụng kênh chỉ được nhắn kèm ảnh/video';
              return `\`.${cmd}\``;
            })
            .join('\n')
      },
      RULES: {
        NAME: 'Cách hoạt động',
        VALUE:
          '1. **Quản trị viên** thêm kênh vào danh sách bằng `.onlymedia add`\n' +
          '2. Trong kênh chỉ được nhắn kèm ảnh/video, **người dùng** bắt buộc phải đính kèm ảnh hoặc video\n' +
          '3. Tin nhắn chỉ có text sẽ **tự động bị xóa** và cảnh báo tạm thời 5 giây\n' +
          '4. Tin nhắn có text + ảnh/video sẽ **không bị xóa**'
      }
    }
  },

  // ============================================
  // FIELDS (Reusable field objects)
  // ============================================
  FIELDS: {
    USAGE_ADD: {
      name: 'Cách dùng (thêm)',
      value: '`.onlymedia add <#kênh1> <#kênh2>`',
      inline: false
    },
    EXAMPLE_ADD: {
      name: 'Ví dụ (thêm)',
      value: '`.onlymedia add #gallery #memes`',
      inline: true
    },
    USAGE_REMOVE: {
      name: 'Cách dùng (xóa)',
      value: '`.onlymedia remove <#kênh1> <#kênh2>`',
      inline: false
    },
    EXAMPLE_REMOVE: {
      name: 'Ví dụ (xóa)',
      value: '`.onlymedia remove #gallery`',
      inline: true
    }
  }
};
