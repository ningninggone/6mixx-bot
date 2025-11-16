/**
 * Centralized messages cho Confession System
 * Tổ chức tất cả embed messages, modal titles, button labels theo categories
 * Không chứa emoji/icon theo yêu cầu
 */

export const MESSAGES = {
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
      TITLE: 'KHÔNG ĐỦ QUYỀN',
      DESCRIPTION:
        'Chỉ Quản trị viên mới có thể thực hiện hành động này. Vui lòng liên hệ Quản trị viên để được cấp quyền.'
    },
    INSUFFICIENT_PERMISSION_INFO: {
      TITLE: 'KHÔNG ĐỦ QUYỀN',
      DESCRIPTION:
        'Chỉ Quản trị viên mới có thể xem chi tiết confession. Vui lòng liên hệ Quản trị viên để được cấp quyền.'
    },
    INSUFFICIENT_PERMISSION_LIST: {
      TITLE: 'KHÔNG ĐỦ QUYỀN',
      DESCRIPTION:
        'Chỉ Quản trị viên mới có thể xem danh sách confession. Vui lòng liên hệ Quản trị viên để được cấp quyền.'
    },
    INSUFFICIENT_PERMISSION_SETUP: {
      TITLE: 'KHÔNG ĐỦ QUYỀN',
      DESCRIPTION:
        'Chỉ Quản trị viên mới có thể thiết lập hệ thống confession. Vui lòng liên hệ Quản trị viên để được cấp quyền.'
    },

    INVALID_ID: {
      TITLE: 'ID CONFESSION KHÔNG HỢP LỆ',
      DESCRIPTION:
        'Không thể xác định ID confession. Vui lòng thử lại hoặc liên hệ Quản trị viên nếu lỗi vẫn tiếp tục.'
    },
    INVALID_PAGE: {
      TITLE: 'TRANG KHÔNG HỢP LỆ',
      DESCRIPTION: 'Số trang phải là số nguyên dương. Vui lòng kiểm tra lại và thử lại.'
    },
    INVALID_CONTENT: {
      TITLE: 'NỘI DUNG KHÔNG HỢP LỆ',
      DESCRIPTION: 'Nội dung confession không được để trống. Vui lòng nhập nội dung và thử lại.'
    },
    INVALID_COMMENT_CONTENT: {
      TITLE: 'NỘI DUNG KHÔNG HỢP LỆ',
      DESCRIPTION: 'Nội dung bình luận không được để trống. Vui lòng nhập nội dung và thử lại.'
    },

    NOT_FOUND: {
      TITLE: 'KHÔNG TÌM THẤY CONFESSION',
      DESCRIPTION:
        'Confession này không tồn tại hoặc đã được xử lý. Vui lòng kiểm tra lại ID confession.'
    },
    NOT_FOUND_INFO: {
      TITLE: 'KHÔNG TÌM THẤY CONFESSION',
      DESCRIPTION: confessionId =>
        `Confession #${confessionId} không tồn tại trong server này. Vui lòng kiểm tra lại ID hoặc sử dụng lệnh \`.cfslist\` để xem danh sách confession.`
    },
    NOT_FOUND_CHANNEL: {
      TITLE: 'KHÔNG TÌM THẤY KÊNH',
      DESCRIPTION: channelId =>
        `Không tìm thấy kênh <#${channelId}>. Vui lòng kiểm tra lại và đảm bảo Bot có quyền truy cập.`
    },
    NOT_FOUND_THREAD: {
      TITLE: 'KHÔNG TÌM THẤY BÀI ĐĂNG',
      DESCRIPTION:
        'Không tìm thấy bài đăng của confession này. Vui lòng liên hệ Quản trị viên để kiểm tra.'
    },
    NOT_FOUND_APPROVAL_CHANNEL: {
      TITLE: 'KHÔNG TÌM THẤY KÊNH DUYỆT',
      DESCRIPTION:
        'Kênh duyệt không tồn tại hoặc Bot không có quyền truy cập. Vui lòng liên hệ Quản trị viên để kiểm tra cấu hình.'
    },
    NOT_FOUND_POST_CHANNEL: {
      TITLE: 'KHÔNG TÌM THẤY KÊNH ĐĂNG',
      DESCRIPTION:
        'Không tìm thấy kênh để đăng confession. Vui lòng liên hệ Quản trị viên để kiểm tra cấu hình.'
    },

    INVALID_CHANNEL_TYPE_THREAD: {
      TITLE: 'LOẠI KÊNH KHÔNG HỢP LỆ',
      DESCRIPTION: 'Kênh bài đăng phải là kênh diễn đàn. Vui lòng chọn đúng loại kênh và thử lại.'
    },
    INVALID_CHANNEL_TYPE_APPROVAL: {
      TITLE: 'LOẠI KÊNH KHÔNG HỢP LỆ',
      DESCRIPTION:
        'Kênh duyệt phải là kênh văn bản hoặc kênh thông báo. Vui lòng chọn đúng loại kênh và thử lại.'
    },
    INVALID_CHANNEL_TYPE_POST: {
      TITLE: 'LOẠI KÊNH KHÔNG HỢP LỆ',
      DESCRIPTION:
        'Kênh đăng confession phải là kênh diễn đàn. Vui lòng liên hệ Quản trị viên để cấu hình lại.'
    },

    MISSING_PERMISSIONS_THREAD: {
      TITLE: 'THIẾU QUYỀN',
      DESCRIPTION:
        'Bot cần các quyền: Tạo Bài Đăng Công Khai, Gửi Tin Nhắn Trong Bài Đăng và Xem Kênh trong kênh diễn đàn. Vui lòng cấp quyền cho Bot và thử lại.'
    },
    MISSING_PERMISSIONS_APPROVAL: {
      TITLE: 'THIẾU QUYỀN',
      DESCRIPTION:
        'Bot cần các quyền: Gửi Tin Nhắn và Xem Kênh trong kênh duyệt. Vui lòng cấp quyền cho Bot và thử lại.'
    },

    MISSING_ARGS_INFO: {
      TITLE: 'THIẾU THÔNG TIN',
      DESCRIPTION: 'Cần cung cấp Confession ID để xem chi tiết.'
    },
    MISSING_ARGS_SETUP: {
      TITLE: 'THIẾU THÔNG TIN',
      DESCRIPTION:
        'Cần cung cấp ID của kênh bài đăng và kênh duyệt để thiết lập hệ thống confession.'
    },

    NOT_SETUP: {
      TITLE: 'HỆ THỐNG CONFESSION CHƯA ĐƯỢC THIẾT LẬP',
      DESCRIPTION:
        'Hệ thống confession chưa được thiết lập. Vui lòng liên hệ Quản trị viên để thiết lập hệ thống trước khi sử dụng.'
    },
    INVALID_CONFIG: {
      TITLE: 'CẤU HÌNH KHÔNG HỢP LỆ',
      DESCRIPTION:
        'Không tìm thấy cấu hình kênh đăng confession. Vui lòng liên hệ Quản trị viên để thiết lập lại hệ thống confession.'
    },

    NOT_AUTHORIZED_USER: {
      TITLE: 'KHÔNG PHẢI NGƯỜI GỬI FORM',
      DESCRIPTION: 'Bạn không phải người gửi form này. Vui lòng tạo form mới để gửi confession.'
    },

    CANNOT_OPEN_SUBMIT_FORM: {
      TITLE: 'KHÔNG THỂ MỞ FORM GỬI CONFESSION',
      DESCRIPTION: 'Đã xảy ra lỗi khi mở form gửi confession. Vui lòng thử lại sau.'
    },
    CANNOT_OPEN_COMMENT_FORM: {
      TITLE: 'KHÔNG THỂ MỞ FORM BÌNH LUẬN',
      DESCRIPTION: 'Đã xảy ra lỗi khi mở form bình luận. Vui lòng thử lại sau.'
    },
    CANNOT_SUBMIT: {
      TITLE: 'KHÔNG THỂ GỬI CONFESSION',
      DESCRIPTION:
        'Đã xảy ra lỗi khi gửi confession. Vui lòng thử lại sau hoặc liên hệ Quản trị viên nếu lỗi vẫn tiếp tục.'
    },
    CANNOT_APPROVE: {
      TITLE: 'KHÔNG THỂ DUYỆT CONFESSION',
      DESCRIPTION:
        'Đã xảy ra lỗi khi duyệt confession. Vui lòng thử lại sau hoặc liên hệ Quản trị viên nếu lỗi vẫn tiếp tục.'
    },
    CANNOT_REJECT: {
      TITLE: 'KHÔNG THỂ TỪ CHỐI CONFESSION',
      DESCRIPTION:
        'Đã xảy ra lỗi khi từ chối confession. Vui lòng thử lại sau hoặc liên hệ Quản trị viên nếu lỗi vẫn tiếp tục.'
    },
    CANNOT_DELETE: {
      TITLE: 'KHÔNG THỂ XÓA CONFESSION',
      DESCRIPTION:
        'Đã xảy ra lỗi khi xóa confession. Vui lòng thử lại sau hoặc liên hệ Quản trị viên nếu lỗi vẫn tiếp tục.'
    },
    CANNOT_COMMENT: {
      TITLE: 'KHÔNG THỂ GỬI BÌNH LUẬN',
      DESCRIPTION:
        'Đã xảy ra lỗi khi gửi bình luận. Vui lòng thử lại sau hoặc liên hệ Quản trị viên nếu lỗi vẫn tiếp tục.'
    },
    CANNOT_LOAD_INFO: {
      TITLE: 'KHÔNG THỂ TẢI THÔNG TIN CONFESSION',
      DESCRIPTION:
        'Đã xảy ra lỗi khi truy vấn thông tin confession. Vui lòng thử lại sau hoặc liên hệ Quản trị viên nếu lỗi vẫn tiếp tục.'
    },
    CANNOT_LOAD_LIST: {
      TITLE: 'KHÔNG THỂ TẢI DANH SÁCH CONFESSION',
      DESCRIPTION:
        'Đã xảy ra lỗi khi truy vấn danh sách confession. Vui lòng thử lại sau hoặc liên hệ Quản trị viên nếu lỗi vẫn tiếp tục.'
    },
    CANNOT_UPDATE_LIST: {
      TITLE: 'KHÔNG THỂ CẬP NHẬT DANH SÁCH',
      DESCRIPTION:
        'Đã xảy ra lỗi khi cập nhật danh sách confession. Vui lòng thử lại sau hoặc liên hệ Quản trị viên nếu lỗi vẫn tiếp tục.'
    },
    CANNOT_SETUP: {
      TITLE: 'KHÔNG THỂ THIẾT LẬP HỆ THỐNG CONFESSION',
      DESCRIPTION:
        'Đã xảy ra lỗi khi thiết lập hệ thống confession. Vui lòng thử lại sau hoặc liên hệ Quản trị viên nếu lỗi vẫn tiếp tục.'
    },
    CANNOT_HANDLE_ACTION: {
      TITLE: 'KHÔNG THỂ XỬ LÝ HÀNH ĐỘNG',
      DESCRIPTION:
        'Đã xảy ra lỗi khi xử lý hành động. Vui lòng thử lại sau hoặc liên hệ Quản trị viên nếu lỗi vẫn tiếp tục.'
    },
    SYSTEM_ERROR: {
      TITLE: 'LỖI HỆ THỐNG',
      DESCRIPTION: 'Đã xảy ra lỗi không mong muốn. Vui lòng thử lại sau.'
    }
  },

  // ============================================
  // WARNING MESSAGES
  // ============================================
  WARNINGS: {
    INVALID_PAGE_NUMBER: {
      TITLE: 'TRANG KHÔNG TỒN TẠI',
      DESCRIPTION: totalPages =>
        `Chỉ có ${totalPages} trang. Vui lòng chọn số trang từ 1 đến ${totalPages}.`
    },
    NO_CONFESSIONS: {
      TITLE: 'KHÔNG CÓ CONFESSION NÀO',
      DESCRIPTION: 'Chưa có confession nào trong hệ thống. Hãy bắt đầu tạo confession đầu tiên.'
    },
    NO_CONFESSIONS_FILTER: {
      TITLE: 'KHÔNG CÓ CONFESSION NÀO',
      DESCRIPTION:
        'Chưa có confession nào với bộ lọc này. Hãy thử bộ lọc khác hoặc chờ confessions mới được tạo.'
    },
    DELETE_CONFIRM: {
      TITLE: 'XÁC NHẬN XÓA CONFESSION',
      DESCRIPTION: (confessionId, status) =>
        `Bạn có chắc chắn muốn xóa **Confession #${confessionId}**?\n\n` +
        `**Trạng thái:** ${status}\n\n` +
        `Hành động này sẽ:\n` +
        `• Xóa confession khỏi cơ sở dữ liệu\n` +
        `• Xóa bài đăng trong kênh diễn đàn (nếu đã được đăng)\n` +
        `• Xóa tin nhắn trong kênh duyệt\n` +
        `• Không thể hoàn tác!`
    },
    REJECTED_DM: {
      TITLE: 'CONFESSION KHÔNG ĐƯỢC DUYỆT',
      DESCRIPTION: confessionId =>
        `Confession #${confessionId} của bạn không được duyệt. Bạn có thể tạo confession mới nếu muốn.`
    }
  },

  // ============================================
  // SUCCESS MESSAGES
  // ============================================
  SUCCESS: {
    SUBMITTED: {
      TITLE: 'ĐÃ GỬI CONFESSION THÀNH CÔNG',
      DESCRIPTION:
        'Confession của bạn đã được gửi và đang chờ duyệt. Bot sẽ gửi tin nhắn riêng (DM) khi confession được duyệt hoặc từ chối.'
    },
    APPROVED: {
      TITLE: 'ĐÃ DUYỆT CONFESSION',
      DESCRIPTION: (confessionId, threadId) =>
        `Confession #${confessionId} đã được duyệt và đăng thành công vào bài đăng <#${threadId}>.`
    },
    APPROVED_DM: {
      TITLE: 'ĐÃ DUYỆT VÀ ĐĂNG CONFESSION',
      DESCRIPTION: confessionId =>
        `Confession #${confessionId} của bạn đã được duyệt và đăng thành công. Bạn có thể xem confession tại bài đăng đã được tạo.`
    },
    REJECTED: {
      TITLE: 'ĐÃ TỪ CHỐI CONFESSION',
      DESCRIPTION: confessionId =>
        `Confession #${confessionId} đã được từ chối thành công. Người gửi đã nhận được thông báo qua tin nhắn riêng (DM).`
    },
    DELETED: {
      TITLE: 'ĐÃ XÓA CONFESSION',
      DESCRIPTION: confessionId =>
        `Confession #${confessionId} đã được xóa thành công.\n\nĐã xóa bài đăng (bài đăng) và tin nhắn trong kênh duyệt (nếu có).`
    },
    COMMENT_SENT: {
      TITLE: 'ĐÃ GỬI BÌNH LUẬN',
      DESCRIPTION: 'Bình luận của bạn đã được gửi thành công.'
    },
    SETUP_COMPLETE: {
      TITLE: 'ĐÃ THIẾT LẬP HỆ THỐNG CONFESSION',
      DESCRIPTION:
        'Đã tạo bài đăng hướng dẫn và cấu hình hệ thống confession thành công. Bạn có thể bắt đầu sử dụng ngay.'
    }
  },

  // ============================================
  // INFO MESSAGES
  // ============================================
  INFO: {
    LIST_TITLE: 'DANH SÁCH CONFESSION',
    DELETE_CANCELED: {
      TITLE: 'ĐÃ HỦY YÊU CẦU XÓA',
      DESCRIPTION: confessionId =>
        `Đã hủy yêu cầu xóa Confession #${confessionId}. Confession vẫn được giữ nguyên.`
    }
  },

  // ============================================
  // HELP MESSAGES
  // ============================================
  HELP: {
    MAIN_TITLE: 'HƯỚNG DẪN HỆ THỐNG CONFESSION',
    MAIN_DESCRIPTION:
      'Hệ thống confession cho phép bạn gửi confession ẩn danh hoặc hiện tên sau khi được duyệt.\n\n' +
      '**Phần thưởng:** Nhận **5000 coin** mỗi khi confession được duyệt!',

    SECTIONS: {
      SETUP: {
        NAME: 'THIẾT LẬP',
        VALUE:
          '`.cfssetup` (aliases: `cfscaidat`) `<thread_channel_id> <approval_channel_id>` - Thiết lập kênh confession và kênh duyệt\n' +
          'Lưu ý: Kênh bài đăng phải là Kênh diễn đàn'
      },
      MANAGEMENT: {
        NAME: 'QUẢN LÝ (CHỈ QUẢN TRỊ VIÊN)',
        VALUE:
          '`.cfslist` (aliases: `cfsl`, `cfsds`) `[page] [filter]` - Xem danh sách confession (filter: all/pending/approved/deleted)\n' +
          '`.cfsinfo` (aliases: `cfs`) `<confession_id>` - Xem chi tiết confession và quản lý\n' +
          '`.cfshelp` (aliases: `cfsh`) - Hiển thị hướng dẫn confession'
      },
      USAGE: {
        NAME: 'CÁCH SỬ DỤNG',
        VALUE:
          '1. **Quản trị viên** thiết lập hệ thống bằng `.cfssetup`\n' +
          '2. Bot tạo bài đăng hướng dẫn trong Kênh diễn đàn\n' +
          '3. **Người dùng** vào bài đăng và nhấn nút "Gửi Hiện Tên" hoặc "Gửi Ẩn Danh"\n' +
          '4. Điền form và gửi confession\n' +
          '5. **Quản trị viên** duyệt/từ chối confession trong kênh duyệt\n' +
          '6. Confession được duyệt sẽ được đăng công khai vào Kênh diễn đàn\n' +
          '7. **Người đăng nhận 5000 coin thưởng** khi confession được duyệt\n' +
          '8. Người dùng nhận thông báo qua tin nhắn riêng (DM) khi confession được duyệt/từ chối'
      }
    }
  },

  // ============================================
  // MODAL TITLES
  // ============================================
  MODAL_TITLES: {
    SUBMIT: 'Gửi Confession',
    COMMENT: 'Bình luận ẩn danh'
  },

  // ============================================
  // BUTTON LABELS
  // ============================================
  BUTTON_LABELS: {
    SUBMIT_NAMED: 'Gửi Hiện Tên',
    SUBMIT_ANONYMOUS: 'Gửi Ẩn Danh',
    APPROVE: 'Duyệt',
    REJECT: 'Không duyệt',
    DELETE: 'Xóa',
    DELETE_CONFIRM: 'Đồng ý',
    DELETE_CANCEL: 'Hủy',
    COMMENT_ANONYMOUS: 'Bình luận ẩn danh',
    // Navigation
    FIRST: '⏪ Đầu',
    PREV: '⬅️ Trước',
    NEXT: 'Tiếp ➡️',
    LAST: 'Cuối ⏩',
    // Filters
    FILTER_ALL: 'Tất cả',
    FILTER_APPROVED: 'Đã duyệt',
    FILTER_PENDING: 'Chờ duyệt',
    FILTER_DELETED: 'Đã xóa'
  },

  // ============================================
  // FIELDS (Reusable field objects)
  // ============================================
  FIELDS: {
    USAGE_INFO: {
      name: 'Cách dùng',
      value: '`.cfsinfo <confession_id>`',
      inline: false
    },
    EXAMPLE_INFO: {
      name: 'Ví dụ',
      value: '`.cfsinfo 1`',
      inline: true
    },
    USAGE_SETUP: {
      name: 'Cách dùng',
      value: '`.cfssetup <thread_channel_id> <approval_channel_id>`',
      inline: false
    },
    EXAMPLE_SETUP: {
      name: 'Ví dụ',
      value: '`.cfssetup 1234567890 9876543210`',
      inline: true
    }
  },

  // ============================================
  // EMBED CONFIGS
  // ============================================
  EMBEDS: {
    GUIDE: {
      TITLE: 'HƯỚNG DẪN GỬI CONFESSION',
      DESCRIPTION:
        'Chọn 1 trong 2 nút dưới để gửi confession.\nBot sẽ gửi tin nhắn riêng (DM) để thông báo khi confession của bạn được duyệt.',
      FIELDS: [
        {
          name: 'Gửi hiện tên',
          value:
            '• Hiển thị tên của bạn khi confession được duyệt.\n• Nội dung sẽ được duyệt và đăng công khai.',
          inline: false
        },
        {
          name: 'Gửi ẩn danh',
          value: '• Không hiển thị tên của bạn.\n• Nội dung sẽ được duyệt và đăng công khai.',
          inline: false
        }
      ],
      FOOTER: {
        text: 'Lưu ý: Tất cả confession đều cần được duyệt trước khi hiển thị.'
      }
    }
  }
};
