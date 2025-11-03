/**
 * Centralized messages cho Stat System
 * Tổ chức tất cả embed messages theo categories
 */

export const STAT_MESSAGES = {
  // ============================================
  // ERROR MESSAGES
  // ============================================
  ERRORS: {
    NOT_FOUND_CATEGORY: {
      title: 'KHÔNG TÌM THẤY DANH MỤC',
      description: (categoryId) =>
        `Không tìm thấy danh mục với ID: \`${categoryId}\`. Vui lòng kiểm tra lại ID danh mục và đảm bảo bot có quyền truy cập.`,
    },
    NOT_FOUND_ROLE: {
      title: 'KHÔNG TÌM THẤY ROLE',
      description: (roleId) =>
        `Không tìm thấy role với ID: \`${roleId}\`. Vui lòng kiểm tra lại ID role và đảm bảo bot có quyền truy cập.`,
    },
    INVALID_CATEGORY_TYPE: {
      title: 'LOẠI DANH MỤC KHÔNG HỢP LỆ',
      description:
        'Danh mục không hợp lệ. Vui lòng chọn đúng danh mục và thử lại.',
    },
    INSUFFICIENT_PERMISSION_SETUP: {
      title: 'KHÔNG ĐỦ QUYỀN',
      description:
        'Chỉ Quản trị viên mới có thể thiết lập hệ thống thống kê. Vui lòng liên hệ Quản trị viên để được cấp quyền.',
    },
    MISSING_PERMISSIONS_CHANNEL: {
      title: 'THIẾU QUYỀN',
      description:
        'Bot cần quyền Quản Lý Kênh trong danh mục này để tạo/cập nhật voice channel thống kê. Vui lòng cấp quyền cho bot và thử lại.',
    },
    CANNOT_CREATE_CHANNEL: {
      title: 'KHÔNG THỂ TẠO KÊNH',
      description:
        'Đã xảy ra lỗi khi tạo voice channel. Vui lòng thử lại sau hoặc liên hệ Quản trị viên nếu lỗi vẫn tiếp tục.',
    },
    CANNOT_UPDATE_CHANNEL: {
      title: 'KHÔNG THỂ CẬP NHẬT KÊNH',
      description:
        'Đã xảy ra lỗi khi cập nhật tên voice channel. Kênh có thể đã bị xóa hoặc bot không có quyền chỉnh sửa.',
    },
    SYSTEM_ERROR: {
      title: 'KHÔNG THỂ XỬ LÝ YÊU CẦU',
      description:
        'Đã xảy ra lỗi không mong muốn khi xử lý lệnh. Vui lòng thử lại sau hoặc liên hệ Quản trị viên để được hỗ trợ.',
    },
  },

  // ============================================
  // WARNING MESSAGES
  // ============================================
  WARNINGS: {
    MISSING_ARGS_SETUP: {
      title: 'THIẾU THÔNG TIN',
      description:
        'Cần cung cấp ID của danh mục để thiết lập hệ thống thống kê.',
    },
    NOT_SETUP: {
      title: 'HỆ THỐNG THỐNG KÊ CHƯA ĐƯỢC THIẾT LẬP',
      description:
        'Hệ thống thống kê chưa được thiết lập. Vui lòng dùng lệnh `.statsetup <category_id>` để thiết lập danh mục chứa các voice channel thống kê trước.',
    },
    MISSING_ARGS_ROLE: {
      title: 'THIẾU THÔNG TIN',
      description:
        'Cần cung cấp ID hoặc mention của role để tạo voice channel thống kê.',
      fields: [
        {
          name: 'Cách dùng',
          value: '`.stat role <role_id>` hoặc `.stat role @Role`',
          inline: false,
        },
        {
          name: 'Ví dụ',
          value: '`.stat role 9876543210` hoặc `.stat role @Booster`',
          inline: true,
        },
      ],
    },
    NO_VOICE_CHANNELS: {
      title: 'KHÔNG CÓ VOICE CHANNELS',
      description: (categoryName) =>
        `Danh mục \`${categoryName}\` không chứa voice channels nào.`,
    },
    INVALID_SUBCOMMAND: {
      title: 'LỆNH KHÔNG HỢP LỆ',
      description:
        'Lệnh phụ không hợp lệ. Sử dụng `.stathelp` để xem danh sách lệnh.',
    },
  },

  // ============================================
  // SUCCESS MESSAGES
  // ============================================
  SUCCESS: {
    SETUP_COMPLETE: {
      title: 'ĐÃ THIẾT LẬP HỆ THỐNG THỐNG KÊ',
      description:
        'Đã thiết lập danh mục chứa các voice channel thống kê thành công. Bạn có thể bắt đầu sử dụng ngay.',
    },
    CHANNEL_CREATED: {
      title: 'ĐÃ TẠO VOICE CHANNEL THỐNG KÊ',
      description:
        'Voice channel đã được tạo thành công. Bot sẽ tự động cập nhật số lượng khi có thay đổi.',
    },
    CHANNEL_UPDATED: {
      title: 'ĐÃ CẬP NHẬT VOICE CHANNEL',
      description: 'Tên voice channel đã được cập nhật với số lượng mới nhất.',
    },
  },

  // ============================================
  // INFO MESSAGES
  // ============================================
  INFO: {
    MEMBER_STAT_TITLE: 'THỐNG KÊ VOICE CHANNELS',
    ROLE_STAT_TITLE: 'THỐNG KÊ ROLE',
    TOTAL_MEMBERS: 'Tổng thành viên',
    TOTAL_BOTS: 'Tổng bots',
    MEMBERS_IN_ROLE: 'Thành viên trong role',
    MEMBERS_EXCLUDING_BOTS: 'Thành viên (không tính bots)',
  },

  // ============================================
  // HELP MESSAGES
  // ============================================
  HELP: {
    MAIN_TITLE: 'HƯỚNG DẪN HỆ THỐNG THỐNG KÊ',
    MAIN_DESCRIPTION:
      'Hệ thống thống kê giúp theo dõi số lượng thành viên trong voice channels và roles.',

    SECTIONS: {
      SETUP: {
        NAME: 'THIẾT LẬP',
        VALUE:
          '`.statsetup <category_id>` - Thiết lập danh mục chứa các voice channel thống kê\n' +
          '**Lưu ý:** Khi setup lại sẽ **xóa tất cả** kênh stat và config đã tạo trước đó.',
      },
      MEMBER_STAT: {
        NAME: 'THỐNG KÊ THÀNH VIÊN',
        VALUE:
          '`.stat member` - Tạo voice channel hiển thị tổng số thành viên (không tính bots)\n' +
          'Bạn có thể đổi tên kênh, bot sẽ tự động cập nhật số lượng.',
      },
      ROLE_STAT: {
        NAME: 'THỐNG KÊ ROLE',
        VALUE:
          '`.stat role <role_id>` hoặc `.stat role @Role` - Tạo voice channel hiển thị số lượng thành viên có role đó\n' +
          '**Có thể tạo nhiều role stats:** Mỗi lần chạy lệnh với role khác nhau sẽ tạo một kênh riêng\n' +
          'Bạn có thể đổi tên kênh, bot sẽ tự động cập nhật số lượng.',
      },
      AUTO_UPDATE: {
        NAME: 'TỰ ĐỘNG CẬP NHẬT',
        VALUE:
          'Tên voice channel sẽ tự động cập nhật số lượng khi:\n' +
          '• Có thành viên mới tham gia server\n' +
          '• Có thành viên boost server\n' +
          '• Có thành viên được thêm/xóa role\n\n' +
          'Bot tự động tìm số trong tên kênh và cập nhật, giữ nguyên phần text phía trước.',
      },
    },
  },
};
