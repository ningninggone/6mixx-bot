/**
 * Centralized messages cho Webhook System
 * Tổ chức tất cả embed messages, button labels theo categories
 */

export const MESSAGES = {
  // ============================================
  // ERROR MESSAGES
  // ============================================
  ERRORS: {
    INSUFFICIENT_PERMISSION_CREATE: {
      title: 'KHÔNG ĐỦ QUYỀN TẠO WEBHOOK',
      description:
        'Chỉ Quản trị viên hoặc người có quyền Quản lý Webhook mới có thể tạo webhook. Vui lòng liên hệ Quản trị viên để được cấp quyền.',
    },
    INSUFFICIENT_PERMISSION_SEND: {
      title: 'KHÔNG ĐỦ QUYỀN GỬI WEBHOOK',
      description:
        'Chỉ người điều hành mới có thể gửi tin nhắn qua webhook. Vui lòng liên hệ Quản trị viên để được cấp quyền.',
    },
    INSUFFICIENT_PERMISSION_LIST: {
      title: 'KHÔNG ĐỦ QUYỀN XEM DANH SÁCH',
      description:
        'Chỉ người điều hành mới có thể xem danh sách webhook. Vui lòng liên hệ Quản trị viên để được cấp quyền.',
    },
    INSUFFICIENT_PERMISSION_REMOVE: {
      title: 'KHÔNG ĐỦ QUYỀN XÓA WEBHOOK',
      description:
        'Bạn không có quyền xóa webhook này. Chỉ người tạo webhook hoặc Quản trị viên mới có thể xóa.',
    },

    NOT_FOUND_WEBHOOK: {
      title: 'KHÔNG TÌM THẤY WEBHOOK',
      description: (webhookId) =>
        `Không tìm thấy webhook với ID \`${webhookId}\` trong server này.`,
    },
    INVALID_WEBHOOK_ID: {
      title: 'ID WEBHOOK KHÔNG HỢP LỆ',
      description:
        'ID webhook chỉ được chứa chữ cái, số, gạch dưới (_) và gạch ngang (-). Không được có khoảng trắng hoặc ký tự đặc biệt.',
    },
    WEBHOOK_ID_EXISTS: {
      title: 'ID WEBHOOK ĐÃ TỒN TẠI',
      description: (webhookId) =>
        `Webhook với ID \`${webhookId}\` đã tồn tại trong server này. Vui lòng chọn ID khác.`,
    },
    INVALID_AVATAR_URL: {
      title: 'LINK AVATAR KHÔNG HỢP LỆ',
      description:
        'Link avatar phải là URL hợp lệ và có thể truy cập được. Vui lòng kiểm tra lại link.',
    },
    MAX_WEBHOOKS_REACHED: {
      title: 'ĐẠT GIỚI HẠN WEBHOOK',
      description:
        'Kênh này đã đạt giới hạn 15 webhook. Vui lòng xóa một số webhook cũ trước khi tạo webhook mới.',
    },
    MISSING_PERMISSIONS_CHANNEL: {
      title: 'BOT THIẾU QUYỀN',
      description:
        'Bot cần quyền Quản lý Webhook trong kênh này để tạo webhook. Vui lòng cấp quyền cho bot.',
    },

    CANNOT_CREATE_WEBHOOK: {
      title: 'KHÔNG THỂ TẠO WEBHOOK',
      description:
        'Đã xảy ra lỗi khi tạo webhook. Vui lòng thử lại sau hoặc liên hệ Quản trị viên nếu lỗi vẫn tiếp tục.',
    },
    CANNOT_SEND_WEBHOOK: {
      title: 'KHÔNG THỂ GỬI TIN NHẮN',
      description:
        'Đã xảy ra lỗi khi gửi tin nhắn qua webhook. Webhook có thể đã bị xóa hoặc không còn hợp lệ.',
    },
    CANNOT_DELETE_WEBHOOK: {
      title: 'KHÔNG THỂ XÓA WEBHOOK',
      description:
        'Đã xảy ra lỗi khi xóa webhook. Vui lòng thử lại sau hoặc liên hệ Quản trị viên nếu lỗi vẫn tiếp tục.',
    },
    CANNOT_LOAD_LIST: {
      title: 'KHÔNG THỂ TẢI DANH SÁCH',
      description:
        'Đã xảy ra lỗi khi tải danh sách webhook. Vui lòng thử lại sau hoặc liên hệ Quản trị viên nếu lỗi vẫn tiếp tục.',
    },
  },

  // ============================================
  // WARNING MESSAGES
  // ============================================
  WARNINGS: {
    MISSING_ARGS_CREATE: {
      title: 'THIẾU THÔNG TIN TẠO WEBHOOK',
      description: 'Cần cung cấp ID, tên và link avatar để tạo webhook.',
    },
    MISSING_ARGS_SEND: {
      title: 'THIẾU THÔNG TIN GỬI TIN NHẮN',
      description: 'Cần cung cấp ID webhook và nội dung tin nhắn.',
    },
    MISSING_ARGS_REMOVE: {
      title: 'THIẾU THÔNG TIN XÓA WEBHOOK',
      description: 'Cần cung cấp ID webhook cần xóa.',
    },
    NO_WEBHOOKS: {
      title: 'CHƯA CÓ WEBHOOK NÀO',
      description: 'Server này chưa có webhook nào. Hãy tạo webhook đầu tiên.',
    },
  },

  // ============================================
  // SUCCESS MESSAGES
  // ============================================
  SUCCESS: {
    WEBHOOK_CREATED: {
      title: 'ĐÃ TẠO WEBHOOK THÀNH CÔNG',
      description:
        'Webhook đã được tạo và lưu vào hệ thống. Bạn có thể bắt đầu sử dụng ngay.',
    },
    MESSAGE_SENT: {
      title: 'ĐÃ GỬI TIN NHẮN THÀNH CÔNG',
      description: 'Tin nhắn đã được gửi qua webhook.',
    },
    WEBHOOK_REMOVED: {
      title: 'ĐÃ XÓA WEBHOOK THÀNH CÔNG',
      description: 'Webhook đã được xóa khỏi hệ thống.',
    },
  },

  // ============================================
  // INFO MESSAGES
  // ============================================
  INFO: {
    LIST_TITLE: 'DANH SÁCH WEBHOOK',
    USAGE_GUIDE:
      '`.whcreate <id> <tên> <avatar_url>` - Tạo webhook\n' +
      '`.whsend <id> <nội_dung>` - Gửi tin nhắn\n' +
      '`.whlist` - Xem danh sách\n' +
      '`.whremove <id>` - Xóa webhook',
  },

  // ============================================
  // HELP MESSAGES
  // ============================================
  HELP: {
    MAIN_TITLE: 'HƯỚNG DẪN HỆ THỐNG WEBHOOK',
    MAIN_DESCRIPTION:
      'Hệ thống webhook giúp gửi tin nhắn với tên và avatar tùy chỉnh trong các kênh Discord.',

    SECTIONS: {
      SETUP: {
        NAME: 'TẠO WEBHOOK',
        VALUE:
          '`.whcreate <id> <tên> <link_avatar>` - Tạo webhook mới\n' +
          '• ID: Tên định danh duy nhất (chỉ chữ cái, số, _, -)\n' +
          '• Tên: Tên hiển thị (tự động tách từ viết hoa)\n' +
          '• Avatar: Link ảnh đại diện hợp lệ',
      },
      MANAGEMENT: {
        NAME: 'QUẢN LÝ',
        VALUE:
          '`/whsend webhook:<id> message:<nội_dung>` - Slash command với autocomplete & multiple files\n' +
          '`.whlist` - Xem danh sách tất cả webhook\n' +
          '`.whremove <id>` - Xóa webhook (người tạo hoặc admin)',
      },
      USAGE: {
        NAME: 'CÁCH SỬ DỤNG',
        VALUE:
          '1. **Quản trị viên** tạo webhook bằng lệnh `.whcreate`\n' +
          '2. **Người dùng** dùng slash command `/whsend` để gửi tin nhắn\n' +
          '3. Bot sẽ gửi tin nhắn với tên và avatar tùy chỉnh\n' +
          '4. **Đính kèm files**: Hỗ trợ tối đa 4 files cùng lúc qua slash command',
      },
    },
  },

  // ============================================
  // FIELDS (Reusable field objects)
  // ============================================
  FIELDS: {
    USAGE_CREATE: {
      name: 'Cách dùng',
      value: '`.whcreate <id> <tên> <link_avatar>`',
      inline: false,
    },
    EXAMPLE_CREATE: {
      name: 'Ví dụ',
      value: '`.whcreate cst CảnhSátTrưởng https://example.com/avatar.png`',
      inline: true,
    },
    USAGE_SEND: {
      name: 'Cách dùng',
      value: '`.whsend <webhook_id> <nội_dung>`',
      inline: false,
    },
    EXAMPLE_SEND: {
      name: 'Ví dụ',
      value: '`.whsend cst Xin chào mọi người!`',
      inline: true,
    },
    USAGE_REMOVE: {
      name: 'Cách dùng',
      value: '`.whremove <webhook_id>`',
      inline: false,
    },
    EXAMPLE_REMOVE: {
      name: 'Ví dụ',
      value: '`.whremove cst`',
      inline: true,
    },
  },
};
