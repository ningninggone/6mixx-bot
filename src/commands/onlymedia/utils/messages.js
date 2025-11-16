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
      TITLE: 'KHÔNG CÓ QUYỀN',
      DESCRIPTION: (permissionName) => `Bạn không có quyền ${permissionName} để sử dụng lệnh này. Vui lòng thử lại hoặc liên hệ Quản Trị Viên.`
    }
  },

  // ============================================
  // ERROR MESSAGES
  // ============================================
  ERRORS: {
    INSUFFICIENT_PERMISSION: {
      title: 'KHÔNG ĐỦ QUYỀN',
      description:
        'Chỉ Quản trị viên mới có thể thiết lập hệ thống chỉ được nhắn kèm ảnh/video. Vui lòng liên hệ Quản trị viên để được cấp quyền.'
    },

    NOT_FOUND_CHANNEL: {
      title: 'KHÔNG TÌM THẤY KÊNH',
      description: channelId =>
        `Không tìm thấy kênh <#${channelId}>. Vui lòng kiểm tra lại và đảm bảo bot có quyền truy cập.`
    },

    INVALID_CHANNEL_TYPE: {
      title: 'LOẠI KÊNH KHÔNG HỢP LỆ',
      description:
        'Kênh phải là kênh văn bản hoặc kênh thông báo. Vui lòng chọn đúng loại kênh và thử lại.'
    },

    MISSING_PERMISSIONS: {
      title: 'THIẾU QUYỀN',
      description:
        'Bot cần các quyền: Quản Lý Tin Nhắn, Gửi Tin Nhắn và Xem Kênh. Vui lòng cấp quyền cho bot và thử lại.'
    },

    CANNOT_SETUP: {
      title: 'KHÔNG THỂ THIẾT LẬP HỆ THỐNG',
      description:
        'Đã xảy ra lỗi khi thiết lập hệ thống chỉ được nhắn kèm ảnh/video. Vui lòng thử lại sau hoặc liên hệ Quản trị viên nếu lỗi vẫn tiếp tục.'
    },

    CANNOT_LOAD_LIST: {
      title: 'KHÔNG THỂ TẢI DANH SÁCH',
      description:
        'Đã xảy ra lỗi khi truy vấn danh sách kênh. Vui lòng thử lại sau hoặc liên hệ Quản trị viên nếu lỗi vẫn tiếp tục.'
    }
  },

  // ============================================
  // WARNING MESSAGES
  // ============================================
  WARNINGS: {
    MISSING_MEDIA: {
      title: 'CHỈ ĐƯỢC NHẮN KÈM MEDIA',
      description:
        'Kênh này chỉ cho phép gửi tin nhắn kèm ảnh hoặc video. Tin nhắn của bạn đã bị xóa.'
    },

    INVALID_SUBCOMMAND: {
      title: 'LỆNH PHỤ KHÔNG HỢP LỆ',
      description:
        'Chỉ hỗ trợ các lệnh phụ: `add` hoặc `remove`. Vui lòng kiểm tra lại cú pháp lệnh.'
    },

    MISSING_ARGS: {
      title: 'THIẾU THÔNG TIN',
      description:
        'Cần cung cấp các kênh để thêm hoặc xóa khỏi danh sách kênh chỉ được nhắn kèm ảnh/video.'
    },

    NO_CHANNELS: {
      title: 'CHƯA CÓ KÊNH NÀO',
      description:
        'Chưa có kênh nào được thiết lập cho hệ thống chỉ được nhắn kèm ảnh/video. Hãy bắt đầu thêm kênh đầu tiên.'
    },

    CHANNEL_NOT_IN_LIST: {
      title: 'KÊNH KHÔNG TRONG DANH SÁCH',
      description:
        'Kênh này chưa được thêm vào danh sách kênh chỉ được nhắn kèm ảnh/video. Vui lòng kiểm tra lại.'
    }
  },

  // ============================================
  // SUCCESS MESSAGES
  // ============================================
  SUCCESS: {
    ADDED_CHANNELS: {
      title: 'ĐÃ THÊM KÊNH THÀNH CÔNG',
      description:
        'Đã thêm các kênh vào danh sách kênh chỉ được nhắn kèm ảnh/video. Các tin nhắn không kèm ảnh/video sẽ tự động bị xóa.'
    },

    REMOVED_CHANNELS: {
      title: 'ĐÃ XÓA KÊNH THÀNH CÔNG',
      description:
        'Đã xóa các kênh khỏi danh sách kênh chỉ được nhắn kèm ảnh/video. Kênh này giờ cho phép gửi tin nhắn text thông thường.'
    }
  },

  // ============================================
  // INFO MESSAGES
  // ============================================
  INFO: {
    LIST_TITLE: 'DANH SÁCH KÊNH CHỈ ĐƯỢC NHẮN KÈM ẢNH/VIDEO'
  },

  // ============================================
  // HELP MESSAGES
  // ============================================
  HELP: {
    MAIN_TITLE: 'HƯỚNG DẪN HỆ THỐNG CHỈ ĐƯỢC NHẮN KÈM ẢNH/VIDEO',
    MAIN_DESCRIPTION:
      'Hệ thống chỉ được nhắn kèm ảnh/video tự động xóa các tin nhắn chỉ có văn bản (không kèm ảnh hoặc video) trong các kênh được cài đặt.',

    SECTIONS: {
      SETUP: {
        NAME: 'THIẾT LẬP',
        VALUE:
          '`.onlymedia add <#kênh1> <#kênh2>` - Thêm kênh vào danh sách kênh chỉ được nhắn kèm ảnh/video\n' +
          '`.onlymedia remove <#kênh1> <#kênh2>` - Xóa kênh khỏi danh sách kênh chỉ được nhắn kèm ảnh/video'
      },
      MANAGEMENT: {
        NAME: 'QUẢN LÝ',
        VALUE:
          '`.onlymedialist` - Xem danh sách các kênh đang áp dụng kênh chỉ được nhắn kèm ảnh/video'
      },
      USAGE: {
        NAME: 'CÁCH SỬ DỤNG',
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

