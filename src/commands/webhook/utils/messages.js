/**
 * Centralized messages for Webhook System
 * All embed messages, button labels organized by categories
 */

export const MESSAGES = {
  // ============================================
  // PERMISSION MESSAGES
  // ============================================
  PERMISSIONS: {
    NO_PERMISSION: {
      title: 'KHÔNG CÓ QUYỀN',
      description: permissionName =>
        `Bạn không có quyền ${permissionName} để sử dụng lệnh này. Vui lòng thử lại hoặc liên hệ Quản Trị Viên.`
    }
  },

  // ============================================
  // ERROR MESSAGES
  // ============================================
  ERRORS: {
    INSUFFICIENT_PERMISSION_REMOVE: {
      title: 'KHÔNG ĐỦ QUYỀN XÓA WEBHOOK',
      description:
        'Bạn không có quyền xóa webhook này. Chỉ người tạo webhook hoặc Quản trị viên mới có thể xóa.'
    },

    NOT_FOUND_WEBHOOK: {
      title: 'KHÔNG TÌM THẤY WEBHOOK',
      description: webhookId => `Không tìm thấy webhook với ID \`${webhookId}\` trong server này.`
    },
    INVALID_WEBHOOK_ID: {
      title: 'ID WEBHOOK KHÔNG HỢP LỆ',
      description:
        'ID webhook chỉ được chứa chữ cái, số, gạch dưới (_) và gạch ngang (-). Không được có khoảng trắng hoặc ký tự đặc biệt.'
    },
    WEBHOOK_ID_EXISTS: {
      title: 'ID WEBHOOK ĐÃ TỒN TẠI',
      description: webhookId =>
        `Webhook với ID \`${webhookId}\` đã tồn tại trong server này. Vui lòng chọn ID khác.`
    },
    INVALID_AVATAR_URL: {
      title: 'LINK AVATAR KHÔNG HỢP LỆ',
      description:
        'Link avatar phải là URL hợp lệ và có thể truy cập được. Vui lòng kiểm tra lại link.'
    },
    MAX_WEBHOOKS_REACHED: {
      title: 'ĐẠT GIỚI HẠN WEBHOOK',
      description:
        'Kênh này đã đạt giới hạn 15 webhook. Vui lòng xóa một số webhook cũ trước khi tạo webhook mới.'
    },
    MISSING_PERMISSIONS_CHANNEL: {
      title: 'BOT THIẾU QUYỀN',
      description:
        'Bot cần quyền Quản lý Webhook trong kênh này để tạo webhook. Vui lòng cấp quyền cho bot.'
    },

    CANNOT_CREATE_WEBHOOK: {
      title: 'KHÔNG THỂ TẠO WEBHOOK',
      description:
        'Đã xảy ra lỗi khi tạo webhook. Vui lòng thử lại sau hoặc liên hệ Quản trị viên nếu lỗi vẫn tiếp tục.'
    },
    CANNOT_SEND_WEBHOOK: {
      title: 'KHÔNG THỂ GỬI TIN NHẮN',
      description:
        'Đã xảy ra lỗi khi gửi tin nhắn qua webhook. Webhook có thể đã bị xóa hoặc không còn hợp lệ.'
    },
    CANNOT_DELETE_WEBHOOK: {
      title: 'KHÔNG THỂ XÓA WEBHOOK',
      description:
        'Đã xảy ra lỗi khi xóa webhook. Vui lòng thử lại sau hoặc liên hệ Quản trị viên nếu lỗi vẫn tiếp tục.'
    },
    CANNOT_LOAD_LIST: {
      title: 'KHÔNG THỂ TẢI DANH SÁCH',
      description:
        'Đã xảy ra lỗi khi tải danh sách webhook. Vui lòng thử lại sau hoặc liên hệ Quản trị viên nếu lỗi vẫn tiếp tục.'
    },
    INCOMPLETE_DELETE: {
      title: 'XÓA WEBHOOK KHÔNG HOÀN CHỈNH',
      description:
        'Webhook đã được xóa khỏi Discord nhưng chưa được xóa khỏi hệ thống. Vui lòng thử lại hoặc liên hệ Quản trị viên.'
    }
  },

  // ============================================
  // WARNING MESSAGES
  // ============================================
  WARNINGS: {
    MISSING_ARGS_CREATE: {
      title: 'THIẾU THÔNG TIN TẠO WEBHOOK',
      description: 'Cần cung cấp ID, tên và link avatar để tạo webhook.'
    },
    MISSING_ARGS_REMOVE: {
      title: 'THIẾU THÔNG TIN XÓA WEBHOOK',
      description: 'Cần cung cấp ID webhook cần xóa.'
    },
    NO_WEBHOOKS: {
      title: 'CHƯA CÓ WEBHOOK NÀO',
      description: 'Server này chưa có webhook nào. Hãy tạo webhook đầu tiên.'
    }
  },

  // ============================================
  // SUCCESS MESSAGES
  // ============================================
  SUCCESS: {
    WEBHOOK_CREATED: {
      title: 'ĐÃ TẠO WEBHOOK THÀNH CÔNG',
      description: 'Webhook đã được tạo và lưu vào hệ thống. Bạn có thể bắt đầu sử dụng ngay.'
    },
    WEBHOOK_REMOVED: {
      title: 'ĐÃ XÓA WEBHOOK THÀNH CÔNG',
      description: 'Webhook đã được xóa khỏi hệ thống.'
    }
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
      '`.whremove <id>` - Xóa webhook'
  },

  // ============================================
  // HELP MESSAGES
  // ============================================
  HELP: {
    MAIN_TITLE: 'Hướng Dẫn Hệ Thống Webhook',

    SECTIONS: {
      ADMIN_COMMANDS: {
        NAME: 'Lệnh Quản Trị',
        VALUE: (commands) =>
          commands.map(cmd => {
            if (cmd === 'whcreate') return '`.whcreate <id> <tên> <link_avatar>` — Tạo webhook mới';
            if (cmd === 'whsend') return '`/whsend webhook:<id> message:<nội_dung>` — Gửi tin nhắn với mật danh là webhook';
            if (cmd === 'whlist') return '`.whlist` — Xem danh sách các webhook';
            if (cmd === 'whremove') return '`.whremove <id>` — Xóa webhook bất kỳ bằng ID';
            return `\`.${cmd}\``;
          }).join('\n')
      },
      RULES: {
        NAME: 'Luật Chơi',
        VALUE:
          '**Cách tạo webhook:**\n' +
          '• ID: Tên định danh duy nhất (chỉ chữ cái, số, _, -)\n' +
          '• Tên: Tên hiển thị (tự động tách từ viết hoa)\n' +
          '• Avatar: Link ảnh đại diện hợp lệ'
      }
    }
  },

  // ============================================
  // FIELDS (Reusable field objects)
  // ============================================
  FIELDS: {
    USAGE_CREATE: {
      name: 'Cách dùng',
      value: '`.whcreate <id> <tên> <link_avatar>`',
      inline: false
    },
    EXAMPLE_CREATE: {
      name: 'Ví dụ',
      value: '`.whcreate cst CảnhSátTrưởng https://example.com/avatar.png`',
      inline: true
    },
    USAGE_REMOVE: {
      name: 'Cách dùng',
      value: '`.whremove <webhook_id>`',
      inline: false
    },
    EXAMPLE_REMOVE: {
      name: 'Ví dụ',
      value: '`.whremove cst`',
      inline: true
    }
  }
};
