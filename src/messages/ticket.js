/**
 * Centralized messages cho Ticket System
 * Tổ chức tất cả embed messages, button labels theo categories
 */

export const MESSAGES = {
  // ============================================
  // ERROR MESSAGES
  // ============================================
  ERRORS: {
    INSUFFICIENT_PERMISSION_SETUP: {
      title: 'KHÔNG ĐỦ QUYỀN',
      description:
        'Chỉ quản trị viên mới có thể thiết lập hệ thống ticket. Vui lòng liên hệ quản trị viên để được cấp quyền.',
    },
    INSUFFICIENT_PERMISSION_LIST: {
      title: 'KHÔNG ĐỦ QUYỀN',
      description:
        'Chỉ quản trị viên mới có thể xem danh sách ticket. Vui lòng liên hệ quản trị viên để được cấp quyền.',
    },
    INSUFFICIENT_PERMISSION_CLOSE: {
      title: 'KHÔNG ĐỦ QUYỀN',
      description:
        'Chỉ quản trị viên mới có thể đóng ticket. Vui lòng liên hệ quản trị viên để được cấp quyền.',
    },

    NOT_FOUND_CHANNEL: {
      title: 'KHÔNG TÌM THẤY KÊNH',
      description: (channelId) =>
        `Không tìm thấy kênh với ID: \`${channelId}\`. Vui lòng kiểm tra lại ID kênh và đảm bảo bot có quyền truy cập.`,
    },
    NOT_FOUND_CATEGORY: {
      title: 'KHÔNG TÌM THẤY DANH MỤC',
      description: (categoryId) =>
        `Không tìm thấy danh mục với ID: \`${categoryId}\`. Vui lòng kiểm tra lại ID danh mục và đảm bảo bot có quyền truy cập.`,
    },
    NOT_FOUND_TICKET: {
      title: 'KHÔNG TÌM THẤY TICKET',
      description:
        'Không tìm thấy ticket trong kênh này. Vui lòng đảm bảo bạn đang sử dụng lệnh trong kênh ticket hợp lệ.',
    },
    NOT_FOUND_TICKET_CHANNEL: {
      title: 'KHÔNG PHẢI KÊNH TICKET',
      description:
        'Kênh này không phải là kênh ticket. Lệnh này chỉ hoạt động trong các kênh ticket.',
    },

    INVALID_CHANNEL_TYPE: {
      title: 'LOẠI KÊNH KHÔNG HỢP LỆ',
      description:
        'Kênh phải là kênh văn bản hoặc kênh thông báo. Vui lòng chọn đúng loại kênh và thử lại.',
    },
    INVALID_CATEGORY_TYPE: {
      title: 'LOẠI DANH MỤC KHÔNG HỢP LỆ',
      description:
        'Danh mục không hợp lệ. Vui lòng chọn đúng danh mục và thử lại.',
    },

    MISSING_PERMISSIONS_CHANNEL: {
      title: 'THIẾU QUYỀN',
      description:
        'Bot cần các quyền: Gửi Tin Nhắn và Xem Kênh trong kênh này. Vui lòng cấp quyền cho bot và thử lại.',
    },
    MISSING_PERMISSIONS_CATEGORY: {
      title: 'THIẾU QUYỀN',
      description:
        'Bot cần quyền Quản Lý Kênh trong danh mục này để tạo kênh ticket. Vui lòng cấp quyền cho bot và thử lại.',
    },

    MISSING_ARGS_SETUP: {
      title: 'THIẾU THÔNG TIN',
      description:
        'Cần cung cấp ID của kênh gửi ticket và danh mục chứa kênh ticket để thiết lập hệ thống.',
    },

    NOT_SETUP: {
      title: 'HỆ THỐNG TICKET CHƯA ĐƯỢC THIẾT LẬP',
      description:
        'Hệ thống ticket chưa được thiết lập. Vui lòng liên hệ quản trị viên để thiết lập hệ thống trước khi sử dụng.',
    },
    NOT_SETUP_REPORT: {
      title: 'HỆ THỐNG BÁO CÁO CHƯA ĐƯỢC THIẾT LẬP',
      description:
        'Hệ thống báo cáo chưa được thiết lập. Vui lòng liên hệ quản trị viên để thiết lập hệ thống trước khi sử dụng.',
    },
    NOT_SETUP_FEEDBACK: {
      title: 'HỆ THỐNG GÓP Ý CHƯA ĐƯỢC THIẾT LẬP',
      description:
        'Hệ thống góp ý chưa được thiết lập. Vui lòng liên hệ quản trị viên để thiết lập hệ thống trước khi sử dụng.',
    },

    TICKET_ALREADY_CLOSED: {
      title: 'TICKET ĐÃ ĐÓNG',
      description: 'Ticket này đã được đóng trước đó.',
    },

    CANNOT_CREATE_CHANNEL: {
      title: 'KHÔNG THỂ TẠO KÊNH',
      description:
        'Đã xảy ra lỗi khi tạo kênh ticket. Vui lòng thử lại sau hoặc liên hệ quản trị viên nếu lỗi vẫn tiếp tục.',
    },
    CANNOT_CLOSE_TICKET: {
      title: 'KHÔNG THỂ ĐÓNG TICKET',
      description:
        'Đã xảy ra lỗi khi đóng ticket. Vui lòng thử lại sau hoặc liên hệ quản trị viên nếu lỗi vẫn tiếp tục.',
    },
    CANNOT_SETUP: {
      title: 'KHÔNG THỂ THIẾT LẬP HỆ THỐNG TICKET',
      description:
        'Đã xảy ra lỗi khi thiết lập hệ thống ticket. Vui lòng thử lại sau hoặc liên hệ quản trị viên nếu lỗi vẫn tiếp tục.',
    },
    CANNOT_LOAD_LIST: {
      title: 'KHÔNG THỂ TẢI DANH SÁCH TICKET',
      description:
        'Đã xảy ra lỗi khi truy vấn danh sách ticket. Vui lòng thử lại sau hoặc liên hệ quản trị viên nếu lỗi vẫn tiếp tục.',
    },
    CANNOT_UPDATE_LIST: {
      title: 'KHÔNG THỂ CẬP NHẬT DANH SÁCH',
      description:
        'Đã xảy ra lỗi khi cập nhật danh sách ticket. Vui lòng thử lại sau hoặc liên hệ quản trị viên nếu lỗi vẫn tiếp tục.',
    },
    NOT_AUTHORIZED_COMMAND: {
      title: 'KHÔNG PHẢI NGƯỜI GỬI LỆNH',
      description:
        'Bạn không phải người gửi lệnh này. Vui lòng sử dụng lệnh riêng của bạn để xem danh sách tickets.',
    },
  },

  // ============================================
  // WARNING MESSAGES
  // ============================================
  WARNINGS: {
    MISSING_ARGS_SETUP: {
      title: 'THIẾU THÔNG TIN',
      description:
        'Cần cung cấp ID của kênh gửi ticket và danh mục chứa kênh ticket để thiết lập hệ thống.',
    },
    INVALID_PAGE: {
      title: 'TRANG KHÔNG HỢP LỆ',
      description:
        'Số trang phải là số nguyên dương. Vui lòng kiểm tra lại và thử lại.',
    },
    INVALID_PAGE_NUMBER: {
      title: 'TRANG KHÔNG TỒN TẠI',
      description: (totalPages) =>
        `Chỉ có ${totalPages} trang. Vui lòng chọn số trang từ 1 đến ${totalPages}.`,
    },
    NO_TICKETS: {
      title: 'KHÔNG CÓ TICKET NÀO',
      description:
        'Chưa có ticket nào trong hệ thống. Hãy bắt đầu tạo ticket đầu tiên.',
    },
    NO_TICKETS_FILTER: {
      title: 'KHÔNG CÓ TICKET NÀO',
      description:
        'Chưa có ticket nào với bộ lọc này. Hãy thử bộ lọc khác hoặc chờ tickets mới được tạo.',
    },
  },

  // ============================================
  // SUCCESS MESSAGES
  // ============================================
  SUCCESS: {
    SETUP_COMPLETE: {
      title: 'ĐÃ THIẾT LẬP HỆ THỐNG TICKET',
      description:
        'Đã tạo embed và cấu hình hệ thống ticket thành công. Bạn có thể bắt đầu sử dụng ngay.',
    },
    TICKET_CREATED: {
      title: 'ĐÃ TẠO TICKET THÀNH CÔNG',
      description: (ticketId) =>
        `Ticket #${ticketId} đã được tạo thành công. Vui lòng kiểm tra kênh ticket để gửi thông tin.`,
    },
    TICKET_CLOSED: {
      title: 'ĐÃ ĐÓNG TICKET',
      description: (ticketId) =>
        `Ticket #${ticketId} đã được đóng thành công. Kênh ticket đã được xóa.`,
    },
  },

  // ============================================
  // INFO MESSAGES
  // ============================================
  INFO: {
    LIST_TITLE_REPORT: 'DANH SÁCH BÁO CÁO',
    LIST_TITLE_FEEDBACK: 'DANH SÁCH GÓP Ý',
  },

  // ============================================
  // HELP MESSAGES
  // ============================================
  HELP: {
    MAIN_TITLE: 'HƯỚNG DẪN HỆ THỐNG TICKET',
    MAIN_DESCRIPTION:
      'Hệ thống ticket giúp quản lý báo cáo vi phạm và góp ý một cách có tổ chức.',

    SECTIONS: {
      SETUP: {
        NAME: 'THIẾT LẬP',
        VALUE:
          '`.reportsetup <channel_id> <category_id>` - Thiết lập kênh báo cáo và danh mục chứa ticket\n' +
          '`.feedbacksetup <channel_id> <category_id>` - Thiết lập kênh góp ý và danh mục chứa ticket',
      },
      MANAGEMENT: {
        NAME: 'QUẢN LÝ',
        VALUE:
          '`.reportlist [page] [filter]` - Xem danh sách báo cáo (filter: all/open/closed)\n' +
          '`.feedbacklist [page] [filter]` - Xem danh sách góp ý (filter: all/open/closed)\n' +
          '`.closeticket [ghi chú]` - Đóng ticket và xóa kênh (chỉ dùng trong kênh ticket)',
      },
      USAGE: {
        NAME: 'CÁCH SỬ DỤNG',
        VALUE:
          '1. **Quản trị viên** thiết lập hệ thống bằng `.reportsetup` và `.feedbacksetup`\n' +
          '2. **Người dùng** nhấn nút "Báo cáo" hoặc "Góp ý" trong kênh setup\n' +
          '3. Bot tự động tạo kênh ticket riêng cho từng người\n' +
          '4. **Người dùng** nhắn tin trong kênh ticket để mô tả vấn đề/góp ý\n' +
          '5. **Quản trị viên** xem danh sách bằng `.reportlist` hoặc `.feedbacklist`\n' +
          '6. **Quản trị viên** đóng ticket bằng `.closeticket` khi đã xử lý xong',
      },
    },
  },

  // ============================================
  // BUTTON LABELS
  // ============================================
  BUTTON_LABELS: {
    REPORT_SUBMIT: 'Báo cáo',
    FEEDBACK_SUBMIT: 'Góp ý',
    // Navigation
    FIRST: '<<',
    PREV: '<',
    NEXT: '>',
    LAST: '>>',
    // Filters
    FILTER_ALL: 'Tất cả',
    FILTER_OPEN: 'Đang mở',
    FILTER_CLOSED: 'Đã đóng',
  },

  // ============================================
  // FIELDS (Reusable field objects)
  // ============================================
  FIELDS: {
    USAGE_REPORT_SETUP: {
      name: 'Cách dùng',
      value: '`.reportsetup <channel_id> <category_id>`',
      inline: false,
    },
    EXAMPLE_REPORT_SETUP: {
      name: 'Ví dụ',
      value: '`.reportsetup 1234567890 9876543210`',
      inline: true,
    },
    USAGE_FEEDBACK_SETUP: {
      name: 'Cách dùng',
      value: '`.feedbacksetup <channel_id> <category_id>`',
      inline: false,
    },
    EXAMPLE_FEEDBACK_SETUP: {
      name: 'Ví dụ',
      value: '`.feedbacksetup 1234567890 9876543210`',
      inline: true,
    },
  },

  // ============================================
  // EMBED CONFIGS
  // ============================================
  EMBEDS: {
    REPORT_SETUP: {
      title: 'BÁO CÁO VI PHẠM',
      description:
        '- Chỉ xử lý các vấn đề xảy ra trong **VNMIXX**\n- **Không xử lý** tin nhắn riêng (DM)',
      thumbnail: 'https://c.tenor.com/GgBVIlR3cAAAAAAC/tenor.gif',
      fields: [
        {
          name: 'Yêu cầu bắt buộc:',
          value: '- Đính kèm **bằng chứng rõ ràng**\n- Tag người liên quan',
          inline: false,
        },
        {
          name: 'Cách gửi bằng chứng:',
          value:
            '- Chụp ảnh **màn hình đầy đủ**, không cắt xén\n- Hoặc dán **link tin nhắn** *(Chuột phải vào tin nhắn → Copy Message Link)*',
          inline: false,
        },
      ],
      footer: {
        text: 'Hành vi gửi báo cáo không có mục đích gì sẽ bị hạn chế 1 ngày',
      },
    },
    FEEDBACK_SETUP: {
      title: 'GÓP Ý CHO VNMIXX',
      description:
        '- Chỉ tiếp nhận các góp ý liên quan đến **VNMIXX**\n- **Không phản hồi** các góp ý mang tính công kích, không xây dựng',
      thumbnail: 'https://c.tenor.com/qFIvuqvShl8AAAAd/tenor.gif',
      fields: [
        {
          name: 'Yêu cầu bắt buộc:',
          value:
            '- Nêu **nội dung góp ý rõ ràng, cụ thể**\n- Nếu góp ý liên quan đến ai, vui lòng **tag người liên quan** *(nếu có)*',
          inline: false,
        },
        {
          name: 'Cách gửi minh họa:',
          value:
            '- Đính kèm **ảnh chụp màn hình** *(nếu cần minh họa)*\n- Hoặc dán **link tin nhắn** *(Chuột phải vào tin nhắn → Copy Message Link)*',
          inline: false,
        },
      ],
      footer: {
        text: 'Hành vi gửi góp ý không có mục đích gì sẽ bị hạn chế 1 ngày',
      },
    },

    REPORT_WELCOME: {
      title: 'CẢM ƠN BẠN ĐÃ BÁO CÁO',
      description:
        'Bạn hãy nhắn tin ở đây nhé để chúng mình phản hồi báo cáo của bạn.',
      thumbnail: 'https://c.tenor.com/89gpQ1yH0h0AAAAd/tenor.gif',
    },
    FEEDBACK_WELCOME: {
      title: 'CẢM ƠN BẠN ĐÃ ĐÓNG GÓP Ý KIẾN',
      description:
        'Bạn hãy nhắn tin ở đây nhé để chúng mình phản hồi góp ý của bạn.',
      thumbnail: 'https://c.tenor.com/RxZNZSE8pEQAAAAd/tenor.gif',
    },
  },
};
