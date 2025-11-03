/**
 * Centralized messages cho Confession System
 * Tổ chức tất cả embed messages, modal titles, button labels theo categories
 * Không chứa emoji/icon theo yêu cầu
 */

export const MESSAGES = {
  // ============================================
  // ERROR MESSAGES
  // ============================================
  ERRORS: {
    INSUFFICIENT_PERMISSION: {
      title: 'KHÔNG ĐỦ QUYỀN',
      description:
        'Chỉ Quản trị viên mới có thể thực hiện hành động này. Vui lòng liên hệ Quản trị viên để được cấp quyền.',
    },
    INSUFFICIENT_PERMISSION_INFO: {
      title: 'KHÔNG ĐỦ QUYỀN',
      description:
        'Chỉ Quản trị viên mới có thể xem chi tiết confession. Vui lòng liên hệ Quản trị viên để được cấp quyền.',
    },
    INSUFFICIENT_PERMISSION_LIST: {
      title: 'KHÔNG ĐỦ QUYỀN',
      description:
        'Chỉ Quản trị viên mới có thể xem danh sách confession. Vui lòng liên hệ Quản trị viên để được cấp quyền.',
    },
    INSUFFICIENT_PERMISSION_SETUP: {
      title: 'KHÔNG ĐỦ QUYỀN',
      description:
        'Chỉ Quản trị viên mới có thể thiết lập hệ thống confession. Vui lòng liên hệ Quản trị viên để được cấp quyền.',
    },
    INSUFFICIENT_PERMISSION_APPROVE: {
      title: 'KHÔNG ĐỦ QUYỀN',
      description:
        'Chỉ Quản trị viên mới có thể duyệt confession. Vui lòng liên hệ Quản trị viên để được cấp quyền.',
    },
    INSUFFICIENT_PERMISSION_REJECT: {
      title: 'KHÔNG ĐỦ QUYỀN',
      description:
        'Chỉ Quản trị viên mới có thể từ chối confession. Vui lòng liên hệ Quản trị viên để được cấp quyền.',
    },
    INSUFFICIENT_PERMISSION_EDIT_TITLE: {
      title: 'KHÔNG ĐỦ QUYỀN',
      description:
        'Chỉ Quản trị viên mới có thể sửa tiêu đề confession. Vui lòng liên hệ Quản trị viên để được cấp quyền.',
    },
    INSUFFICIENT_PERMISSION_EDIT_CONTENT: {
      title: 'KHÔNG ĐỦ QUYỀN',
      description:
        'Chỉ Quản trị viên mới có thể sửa nội dung confession. Vui lòng liên hệ Quản trị viên để được cấp quyền.',
    },
    INSUFFICIENT_PERMISSION_DELETE: {
      title: 'KHÔNG ĐỦ QUYỀN',
      description:
        'Chỉ Quản trị viên mới có thể xóa confession. Vui lòng liên hệ Quản trị viên để được cấp quyền.',
    },

    INVALID_ID: {
      title: 'ID CONFESSION KHÔNG HỢP LỆ',
      description:
        'Không thể xác định ID confession. Vui lòng thử lại hoặc liên hệ Quản trị viên nếu lỗi vẫn tiếp tục.',
    },
    INVALID_PAGE: {
      title: 'TRANG KHÔNG HỢP LỆ',
      description:
        'Số trang phải là số nguyên dương. Vui lòng kiểm tra lại và thử lại.',
    },
    INVALID_ID_NUMBER: {
      title: 'ID KHÔNG HỢP LỆ',
      description:
        'Confession ID phải là số nguyên dương. Vui lòng kiểm tra lại ID và thử lại.',
    },
    INVALID_CONTENT: {
      title: 'NỘI DUNG KHÔNG HỢP LỆ',
      description:
        'Nội dung confession không được để trống. Vui lòng nhập nội dung và thử lại.',
    },
    INVALID_COMMENT_CONTENT: {
      title: 'NỘI DUNG KHÔNG HỢP LỆ',
      description:
        'Nội dung bình luận không được để trống. Vui lòng nhập nội dung và thử lại.',
    },
    INVALID_TITLE: {
      title: 'TIÊU ĐỀ KHÔNG HỢP LỆ',
      description:
        'Tiêu đề confession không được để trống. Vui lòng nhập tiêu đề và thử lại.',
    },

    NOT_FOUND: {
      title: 'KHÔNG TÌM THẤY CONFESSION',
      description:
        'Confession này không tồn tại hoặc đã được xử lý. Vui lòng kiểm tra lại ID confession.',
    },
    NOT_FOUND_INFO: {
      title: 'KHÔNG TÌM THẤY CONFESSION',
      description: (confessionId) =>
        `Confession #${confessionId} không tồn tại trong server này. Vui lòng kiểm tra lại ID hoặc sử dụng lệnh \`.cfslist\` để xem danh sách confessions.`,
    },
    NOT_FOUND_DELETED: {
      title: 'KHÔNG TÌM THẤY CONFESSION',
      description:
        'Confession này không tồn tại hoặc đã bị xóa. Vui lòng kiểm tra lại ID confession.',
    },
    NOT_FOUND_COMMENT: {
      title: 'KHÔNG TÌM THẤY CONFESSION',
      description:
        'Confession này không tồn tại hoặc chưa được duyệt. Vui lòng kiểm tra lại ID confession.',
    },
    NOT_FOUND_CHANNEL: {
      title: 'KHÔNG TÌM THẤY KÊNH',
      description: (channelId) =>
        `Không tìm thấy kênh với ID: \`${channelId}\`. Vui lòng kiểm tra lại ID kênh và đảm bảo bot có quyền truy cập.`,
    },
    NOT_FOUND_THREAD: {
      title: 'KHÔNG TÌM THẤY BÀI ĐĂNG',
      description:
        'Không tìm thấy bài đăng của confession này. Vui lòng liên hệ Quản trị viên để kiểm tra.',
    },
    NOT_FOUND_APPROVAL_CHANNEL: {
      title: 'KHÔNG TÌM THẤY KÊNH DUYỆT',
      description:
        'Kênh duyệt không tồn tại hoặc bot không có quyền truy cập. Vui lòng liên hệ Quản trị viên để kiểm tra cấu hình.',
    },
    NOT_FOUND_POST_CHANNEL: {
      title: 'KHÔNG TÌM THẤY KÊNH ĐĂNG',
      description:
        'Không tìm thấy kênh để đăng confession. Vui lòng liên hệ Quản trị viên để kiểm tra cấu hình.',
    },

    INVALID_CHANNEL_TYPE_THREAD: {
      title: 'LOẠI KÊNH KHÔNG HỢP LỆ',
      description:
        'Kênh bài đăng phải là kênh diễn đàn (Forum Channel). Vui lòng chọn đúng loại kênh và thử lại.',
    },
    INVALID_CHANNEL_TYPE_APPROVAL: {
      title: 'LOẠI KÊNH KHÔNG HỢP LỆ',
      description:
        'Kênh duyệt phải là kênh văn bản hoặc kênh thông báo. Vui lòng chọn đúng loại kênh và thử lại.',
    },
    INVALID_CHANNEL_TYPE_POST: {
      title: 'LOẠI KÊNH KHÔNG HỢP LỆ',
      description:
        'Kênh đăng confession phải là kênh diễn đàn (Forum Channel). Vui lòng liên hệ Quản trị viên để cấu hình lại.',
    },

    MISSING_PERMISSIONS_THREAD: {
      title: 'THIẾU QUYỀN',
      description:
        'Bot cần các quyền: Tạo Bài Đăng Công Khai, Gửi Tin Nhắn Trong Bài Đăng và Xem Kênh trong kênh diễn đàn. Vui lòng cấp quyền cho bot và thử lại.',
    },
    MISSING_PERMISSIONS_APPROVAL: {
      title: 'THIẾU QUYỀN',
      description:
        'Bot cần các quyền: Gửi Tin Nhắn và Xem Kênh trong kênh duyệt. Vui lòng cấp quyền cho bot và thử lại.',
    },

    MISSING_ARGS_INFO: {
      title: 'THIẾU THÔNG TIN',
      description: 'Cần cung cấp Confession ID để xem chi tiết.',
    },
    MISSING_ARGS_SETUP: {
      title: 'THIẾU THÔNG TIN',
      description:
        'Cần cung cấp ID của kênh bài đăng và kênh duyệt để thiết lập hệ thống confession.',
    },

    NOT_SETUP: {
      title: 'HỆ THỐNG CONFESSION CHƯA ĐƯỢC THIẾT LẬP',
      description:
        'Hệ thống confession chưa được thiết lập. Vui lòng liên hệ Quản trị viên để thiết lập hệ thống trước khi sử dụng.',
    },
    INVALID_CONFIG: {
      title: 'CẤU HÌNH KHÔNG HỢP LỆ',
      description:
        'Không tìm thấy cấu hình kênh đăng confession. Vui lòng liên hệ Quản trị viên để thiết lập lại hệ thống confession.',
    },

    NOT_AUTHORIZED_USER: {
      title: 'KHÔNG PHẢI NGƯỜI GỬI FORM',
      description:
        'Bạn không phải người gửi form này. Vui lòng tạo form mới để gửi confession.',
    },
    NOT_AUTHORIZED_COMMAND: {
      title: 'KHÔNG PHẢI NGƯỜI GỬI LỆNH',
      description:
        'Bạn không phải người gửi lệnh này. Vui lòng sử dụng lệnh riêng của bạn để xem danh sách confessions.',
    },
    NOT_AUTHORIZED_COMMENT: {
      title: 'KHÔNG PHẢI NGƯỜI GỬI FORM',
      description:
        'Bạn không phải người gửi form này. Vui lòng tạo form mới để gửi bình luận.',
    },

    CANNOT_OPEN_SUBMIT_FORM: {
      title: 'KHÔNG THỂ MỞ FORM GỬI CONFESSION',
      description:
        'Đã xảy ra lỗi khi mở form gửi confession. Vui lòng thử lại sau.',
    },
    CANNOT_OPEN_EDIT_TITLE_FORM: {
      title: 'KHÔNG THỂ MỞ FORM SỬA TIÊU ĐỀ',
      description:
        'Đã xảy ra lỗi khi mở form sửa tiêu đề confession. Vui lòng thử lại sau.',
    },
    CANNOT_OPEN_EDIT_CONTENT_FORM: {
      title: 'KHÔNG THỂ MỞ FORM SỬA NỘI DUNG',
      description:
        'Đã xảy ra lỗi khi mở form sửa nội dung confession. Vui lòng thử lại sau.',
    },
    CANNOT_OPEN_COMMENT_FORM: {
      title: 'KHÔNG THỂ MỞ FORM BÌNH LUẬN',
      description: 'Đã xảy ra lỗi khi mở form bình luận. Vui lòng thử lại sau.',
    },
    CANNOT_SUBMIT: {
      title: 'KHÔNG THỂ GỬI CONFESSION',
      description:
        'Đã xảy ra lỗi khi gửi confession. Vui lòng thử lại sau hoặc liên hệ Quản trị viên nếu lỗi vẫn tiếp tục.',
    },
    CANNOT_APPROVE: {
      title: 'KHÔNG THỂ DUYỆT CONFESSION',
      description:
        'Đã xảy ra lỗi khi duyệt confession. Vui lòng thử lại sau hoặc liên hệ Quản trị viên nếu lỗi vẫn tiếp tục.',
    },
    CANNOT_REJECT: {
      title: 'KHÔNG THỂ TỪ CHỐI CONFESSION',
      description:
        'Đã xảy ra lỗi khi từ chối confession. Vui lòng thử lại sau hoặc liên hệ Quản trị viên nếu lỗi vẫn tiếp tục.',
    },
    CANNOT_UPDATE_TITLE: {
      title: 'KHÔNG THỂ CẬP NHẬT TIÊU ĐỀ',
      description:
        'Đã xảy ra lỗi khi cập nhật tiêu đề confession. Vui lòng thử lại sau hoặc liên hệ Quản trị viên nếu lỗi vẫn tiếp tục.',
    },
    CANNOT_UPDATE_CONTENT: {
      title: 'KHÔNG THỂ CẬP NHẬT NỘI DUNG',
      description:
        'Đã xảy ra lỗi khi cập nhật nội dung confession. Vui lòng thử lại sau hoặc liên hệ Quản trị viên nếu lỗi vẫn tiếp tục.',
    },
    CANNOT_DELETE: {
      title: 'KHÔNG THỂ XÓA CONFESSION',
      description:
        'Đã xảy ra lỗi khi xóa confession. Vui lòng thử lại sau hoặc liên hệ Quản trị viên nếu lỗi vẫn tiếp tục.',
    },
    CANNOT_COMMENT: {
      title: 'KHÔNG THỂ GỬI BÌNH LUẬN',
      description:
        'Đã xảy ra lỗi khi gửi bình luận. Vui lòng thử lại sau hoặc liên hệ Quản trị viên nếu lỗi vẫn tiếp tục.',
    },
    CANNOT_SHOW_DELETE_DIALOG: {
      title: 'KHÔNG THỂ HIỂN THỊ DIALOG XÁC NHẬN',
      description:
        'Đã xảy ra lỗi khi hiển thị dialog xác nhận xóa confession. Vui lòng thử lại sau.',
    },
    CANNOT_CANCEL_DELETE: {
      title: 'KHÔNG THỂ HỦY YÊU CẦU',
      description:
        'Đã xảy ra lỗi khi hủy yêu cầu xóa confession. Vui lòng thử lại sau.',
    },
    CANNOT_LOAD_INFO: {
      title: 'KHÔNG THỂ TẢI THÔNG TIN CONFESSION',
      description:
        'Đã xảy ra lỗi khi truy vấn thông tin confession. Vui lòng thử lại sau hoặc liên hệ Quản trị viên nếu lỗi vẫn tiếp tục.',
    },
    CANNOT_LOAD_LIST: {
      title: 'KHÔNG THỂ TẢI DANH SÁCH CONFESSIONS',
      description:
        'Đã xảy ra lỗi khi truy vấn danh sách confessions. Vui lòng thử lại sau hoặc liên hệ Quản trị viên nếu lỗi vẫn tiếp tục.',
    },
    CANNOT_UPDATE_LIST: {
      title: 'KHÔNG THỂ CẬP NHẬT DANH SÁCH',
      description:
        'Đã xảy ra lỗi khi cập nhật danh sách confessions. Vui lòng thử lại sau hoặc liên hệ Quản trị viên nếu lỗi vẫn tiếp tục.',
    },
    CANNOT_UPDATE_LIST_SIMPLE: {
      title: 'KHÔNG THỂ CẬP NHẬT DANH SÁCH',
      description:
        'Đã xảy ra lỗi khi cập nhật danh sách confessions. Vui lòng thử lại sau.',
    },
    CANNOT_SETUP: {
      title: 'KHÔNG THỂ THIẾT LẬP HỆ THỐNG CONFESSION',
      description:
        'Đã xảy ra lỗi khi thiết lập hệ thống confession. Vui lòng thử lại sau hoặc liên hệ Quản trị viên nếu lỗi vẫn tiếp tục.',
    },
    CANNOT_HANDLE_ACTION: {
      title: 'KHÔNG THỂ XỬ LÝ HÀNH ĐỘNG',
      description:
        'Đã xảy ra lỗi khi xử lý hành động. Vui lòng thử lại sau hoặc liên hệ Quản trị viên nếu lỗi vẫn tiếp tục.',
    },
  },

  // ============================================
  // WARNING MESSAGES
  // ============================================
  WARNINGS: {
    MISSING_ARGS_INFO: {
      title: 'THIẾU THÔNG TIN',
      description: 'Cần cung cấp Confession ID để xem chi tiết.',
    },
    MISSING_ARGS_SETUP: {
      title: 'THIẾU THÔNG TIN',
      description:
        'Cần cung cấp ID của kênh bài đăng và kênh duyệt để thiết lập hệ thống confession.',
    },
    INVALID_PAGE: {
      title: 'TRANG KHÔNG HỢP LỆ',
      description:
        'Số trang phải là số nguyên dương. Vui lòng kiểm tra lại và thử lại.',
    },
    INVALID_ID: {
      title: 'ID KHÔNG HỢP LỆ',
      description:
        'Confession ID phải là số nguyên dương. Vui lòng kiểm tra lại ID và thử lại.',
    },
    INVALID_PAGE_NUMBER: {
      title: 'TRANG KHÔNG TỒN TẠI',
      description: (totalPages) =>
        `Chỉ có ${totalPages} trang. Vui lòng chọn số trang từ 1 đến ${totalPages}.`,
    },
    NO_CONFESSIONS: {
      title: 'KHÔNG CÓ CONFESSION NÀO',
      description:
        'Chưa có confession nào trong hệ thống. Hãy bắt đầu tạo confession đầu tiên.',
    },
    NO_CONFESSIONS_FILTER: {
      title: 'KHÔNG CÓ CONFESSION NÀO',
      description:
        'Chưa có confession nào với bộ lọc này. Hãy thử bộ lọc khác hoặc chờ confessions mới được tạo.',
    },
    DELETE_CONFIRM: {
      title: 'XÁC NHẬN XÓA CONFESSION',
      description: (confessionId, title, status) =>
        `Bạn có chắc chắn muốn xóa **Confession #${confessionId}**?\n\n` +
        `**Tiêu đề:** ${title || 'Không có'}\n` +
        `**Trạng thái:** ${status}\n\n` +
        `Hành động này sẽ:\n` +
        `• Xóa confession khỏi cơ sở dữ liệu\n` +
        `• Xóa bài đăng trong kênh diễn đàn (nếu đã được đăng)\n` +
        `• Xóa tin nhắn trong kênh duyệt\n` +
        `• Không thể hoàn tác!`,
    },
    REJECTED_DM: {
      title: 'CONFESSION KHÔNG ĐƯỢC DUYỆT',
      description: (confessionId) =>
        `Confession #${confessionId} của bạn không được duyệt. Bạn có thể tạo confession mới nếu muốn.`,
    },
  },

  // ============================================
  // SUCCESS MESSAGES
  // ============================================
  SUCCESS: {
    SUBMITTED: {
      title: 'ĐÃ GỬI CONFESSION THÀNH CÔNG',
      description:
        'Confession của bạn đã được gửi và đang chờ duyệt. Bot sẽ gửi tin nhắn riêng khi confession được duyệt hoặc từ chối.',
    },
    APPROVED: {
      title: 'ĐÃ DUYỆT CONFESSION',
      description: (confessionId, threadId) =>
        `Confession #${confessionId} đã được duyệt và đăng thành công vào bài đăng <#${threadId}>.`,
    },
    APPROVED_DM: {
      title: 'ĐÃ DUYỆT VÀ ĐĂNG CONFESSION',
      description: (confessionId) =>
        `Confession #${confessionId} của bạn đã được duyệt và đăng thành công. Bạn có thể xem confession tại bài đăng đã được tạo.`,
    },
    REJECTED: {
      title: 'ĐÃ TỪ CHỐI CONFESSION',
      description: (confessionId) =>
        `Confession #${confessionId} đã được từ chối thành công. Người gửi đã nhận được thông báo qua tin nhắn riêng.`,
    },
    TITLE_UPDATED: {
      title: 'ĐÃ CẬP NHẬT TIÊU ĐỀ',
      description: (confessionId) =>
        `Tiêu đề của Confession #${confessionId} đã được cập nhật thành công. Các tin nhắn liên quan đã được cập nhật tự động.`,
    },
    CONTENT_UPDATED: {
      title: 'ĐÃ CẬP NHẬT NỘI DUNG',
      description: (confessionId) =>
        `Nội dung của Confession #${confessionId} đã được cập nhật thành công. Các tin nhắn liên quan đã được cập nhật tự động.`,
    },
    DELETED: {
      title: 'ĐÃ XÓA CONFESSION',
      description: (confessionId) =>
        `Confession #${confessionId} đã được xóa thành công.\n\nĐã xóa bài đăng (bài đăng) và tin nhắn trong kênh duyệt (nếu có).`,
    },
    COMMENT_SENT: {
      title: 'ĐÃ GỬI BÌNH LUẬN',
      description: 'Bình luận của bạn đã được gửi thành công.',
    },
    SETUP_COMPLETE: {
      title: 'ĐÃ THIẾT LẬP HỆ THỐNG CONFESSION',
      description:
        'Đã tạo bài đăng hướng dẫn và cấu hình hệ thống confession thành công. Bạn có thể bắt đầu sử dụng ngay.',
    },
  },

  // ============================================
  // INFO MESSAGES
  // ============================================
  INFO: {
    LIST_TITLE: 'DANH SÁCH CONFESSIONS',
    DELETE_CANCELED: {
      title: 'ĐÃ HỦY YÊU CẦU XÓA',
      description: (confessionId) =>
        `Đã hủy yêu cầu xóa Confession #${confessionId}. Confession vẫn được giữ nguyên.`,
    },
  },

  // ============================================
  // HELP MESSAGES
  // ============================================
  HELP: {
    MAIN_TITLE: 'HƯỚNG DẪN HỆ THỐNG CONFESSION',
    MAIN_DESCRIPTION:
      'Hệ thống confession cho phép bạn gửi confession ẩn danh hoặc hiện tên sau khi được duyệt.',

    SECTIONS: {
      SETUP: {
        NAME: 'THIẾT LẬP',
        VALUE:
          '`.cfssetup <thread_channel_id> <approval_channel_id>` (`cfscaidat`) - Thiết lập kênh confession và kênh duyệt\n' +
          'Lưu ý: Kênh thread phải là Forum Channel',
      },
      MANAGEMENT: {
        NAME: 'QUẢN LÝ (CHỈ QUẢN TRỊ VIÊN)',
        VALUE:
          '`.cfslist [page] [filter]` (`cfsl`, `cfsds`) - Xem danh sách confessions (filter: all/pending/approved/deleted)\n' +
          '`.cfsinfo <confession_id>` (`cfs`) - Xem chi tiết confession và quản lý',
      },
      USAGE: {
        NAME: 'CÁCH SỬ DỤNG',
        VALUE:
          '1. **Quản trị viên** thiết lập hệ thống bằng `.cfssetup`\n' +
          '2. Bot tạo thread hướng dẫn trong Forum Channel\n' +
          '3. **Người dùng** vào thread và nhấn nút "Gửi Hiện Tên" hoặc "Gửi Ẩn Danh"\n' +
          '4. Điền form và gửi confession\n' +
          '5. **Quản trị viên** duyệt/từ chối confession trong kênh duyệt\n' +
          '6. Confession được duyệt sẽ được đăng công khai vào Forum Channel\n' +
          '7. Người dùng nhận thông báo qua DM khi confession được duyệt/từ chối',
      },
    },
  },

  // ============================================
  // MODAL TITLES
  // ============================================
  MODAL_TITLES: {
    SUBMIT: 'Gửi Confession',
    EDIT_TITLE: 'Sửa tiêu đề confession',
    EDIT_CONTENT: 'Sửa nội dung confession',
    COMMENT: 'Bình luận ẩn danh',
  },

  // ============================================
  // BUTTON LABELS
  // ============================================
  BUTTON_LABELS: {
    SUBMIT_NAMED: 'Gửi Hiện Tên',
    SUBMIT_ANONYMOUS: 'Gửi Ẩn Danh',
    APPROVE: 'Duyệt',
    REJECT: 'Không duyệt',
    EDIT_TITLE: 'Sửa tiêu đề',
    EDIT_CONTENT: 'Sửa nội dung',
    DELETE: 'Xóa',
    DELETE_CONFIRM: 'Đồng ý',
    DELETE_CANCEL: 'Hủy',
    COMMENT_ANONYMOUS: 'Bình luận ẩn danh',
    // Navigation
    FIRST: '<<',
    PREV: '<',
    NEXT: '>',
    LAST: '>>',
    // Filters
    FILTER_ALL: 'Tất cả',
    FILTER_APPROVED: 'Đã duyệt',
    FILTER_PENDING: 'Chờ duyệt',
    FILTER_DELETED: 'Đã xóa',
  },

  // ============================================
  // FIELDS (Reusable field objects)
  // ============================================
  FIELDS: {
    USAGE_INFO: {
      name: 'Cách dùng',
      value: '`.cfsinfo <confession_id>`',
      inline: false,
    },
    EXAMPLE_INFO: {
      name: 'Ví dụ',
      value: '`.cfsinfo 1`',
      inline: true,
    },
    USAGE_SETUP: {
      name: 'Cách dùng',
      value: '`.cfssetup <thread_channel_id> <approval_channel_id>`',
      inline: false,
    },
    EXAMPLE_SETUP: {
      name: 'Ví dụ',
      value: '`.cfssetup 1234567890 9876543210`',
      inline: true,
    },
    GUIDE_NAMED: {
      name: 'Gửi hiện tên',
      value:
        '• Hiển thị tên của bạn khi confession được duyệt.\n• Nội dung sẽ được duyệt và đăng công khai.',
      inline: false,
    },
    GUIDE_ANONYMOUS: {
      name: 'Gửi ẩn danh',
      value:
        '• Không hiển thị tên của bạn.\n• Nội dung sẽ được duyệt và đăng công khai.',
      inline: false,
    },
  },

  // ============================================
  // EMBED CONFIGS
  // ============================================
  EMBEDS: {
    GUIDE: {
      title: 'HƯỚNG DẪN GỬI CONFESSION',
      description:
        'Chọn 1 trong 2 nút dưới để gửi confession.\nBot sẽ gửi tin nhắn riêng qua DM để thông báo khi confession của bạn được duyệt.',
      fields: [
        {
          name: 'Gửi hiện tên',
          value:
            '• Hiển thị tên của bạn khi confession được duyệt.\n• Nội dung sẽ được duyệt và đăng công khai.',
          inline: false,
        },
        {
          name: 'Gửi ẩn danh',
          value:
            '• Không hiển thị tên của bạn.\n• Nội dung sẽ được duyệt và đăng công khai.',
          inline: false,
        },
      ],
      footer: {
        text: 'Lưu ý: Tất cả confession đều cần được duyệt trước khi hiển thị.',
      },
    },
  },
};
