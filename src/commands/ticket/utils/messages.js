/**
 * Ticket System Messages
 * All UI strings, embed messages, and button labels
 */

export const MESSAGES = {
  // ============================================
  // PERMISSION MESSAGES - Format: KHÔNG CÓ QUYỀN
  // ============================================
  PERMISSIONS: {
    NO_PERMISSION: {
      title: 'KHÔNG CÓ QUYỀN',
      description: permissionName =>
        `Bạn không có quyền ${permissionName} để sử dụng lệnh này. Vui lòng thử lại hoặc liên hệ Quản Trị Viên.`
    }
  },

  // ============================================
  // ERROR MESSAGES - Format: KHÔNG THỂ + [verb]
  // ============================================
  ERRORS: {
    NOT_FOUND_CHANNEL: {
      title: 'Không Tìm Thấy Kênh',
      description: channelId =>
        `Không tìm thấy kênh <#${channelId}>. Vui lòng kiểm tra lại và đảm bảo bot có quyền truy cập.`
    },
    NOT_FOUND_CATEGORY: {
      title: 'Không Tìm Thấy Danh Mục',
      description: categoryId =>
        `Không tìm thấy danh mục với ID: \`${categoryId}\`. Vui lòng kiểm tra lại ID danh mục và đảm bảo bot có quyền truy cập.`
    },
    NOT_FOUND_TICKET: {
      title: 'Không Tìm Thấy Phiếu',
      description:
        'Không tìm thấy phiếu trong kênh này. Vui lòng đảm bảo bạn đang sử dụng lệnh trong kênh phiếu hợp lệ.'
    },
    NOT_FOUND_TICKET_CHANNEL: {
      title: 'Không Phải Kênh Phiếu',
      description: 'Kênh này không phải là kênh phiếu. Lệnh này chỉ hoạt động trong các kênh phiếu.'
    },

    INVALID_CHANNEL_TYPE: {
      title: 'Không Thể Sử Dụng Kênh Này',
      description:
        'Kênh phải là kênh văn bản hoặc kênh thông báo. Vui lòng chọn đúng loại kênh và thử lại.'
    },

    MISSING_PERMISSIONS_CHANNEL: {
      title: 'Không Thể Truy Cập Kênh',
      description:
        'Bot cần các quyền: Gửi Tin Nhắn và Xem Kênh trong kênh này. Vui lòng cấp quyền cho bot và thử lại.'
    },
    MISSING_PERMISSIONS_CATEGORY: {
      title: 'Không Thể Tạo Kênh',
      description:
        'Bot cần quyền Quản Lý Kênh trong danh mục này để tạo kênh phiếu. Vui lòng cấp quyền cho bot và thử lại.'
    },

    NOT_SETUP: {
      title: 'Không Thể Thực Hiện',
      description:
        'Hệ thống phiếu chưa được thiết lập. Vui lòng liên hệ Quản trị viên để thiết lập hệ thống trước khi sử dụng.'
    },
    NOT_SETUP_REPORT: {
      title: 'Không Thể Tạo Báo Cáo',
      description:
        'Hệ thống báo cáo chưa được thiết lập. Vui lòng liên hệ Quản trị viên để thiết lập hệ thống trước khi sử dụng.'
    },
    NOT_SETUP_FEEDBACK: {
      title: 'Không Thể Tạo Góp Ý',
      description:
        'Hệ thống góp ý chưa được thiết lập. Vui lòng liên hệ Quản trị viên để thiết lập hệ thống trước khi sử dụng.'
    },

    TICKET_ALREADY_CLOSED: {
      title: 'Không Thể Đóng Phiếu',
      description: 'Phiếu này đã được đóng trước đó.'
    },

    CANNOT_CREATE_CHANNEL: {
      title: 'Không Thể Tạo Kênh Phiếu',
      description:
        'Đã xảy ra lỗi khi tạo kênh phiếu. Vui lòng thử lại sau hoặc liên hệ Quản trị viên nếu lỗi vẫn tiếp tục.'
    },
    CANNOT_CLOSE_TICKET: {
      title: 'Không Thể Đóng Phiếu',
      description:
        'Đã xảy ra lỗi khi đóng phiếu. Vui lòng thử lại sau hoặc liên hệ Quản trị viên nếu lỗi vẫn tiếp tục.'
    },
    CANNOT_SETUP: {
      title: 'Không Thể Thiết Lập Hệ Thống',
      description:
        'Đã xảy ra lỗi khi thiết lập hệ thống phiếu. Vui lòng thử lại sau hoặc liên hệ Quản trị viên nếu lỗi vẫn tiếp tục.'
    },
    CANNOT_LOAD_LIST: {
      title: 'Không Thể Tải Danh Sách',
      description:
        'Đã xảy ra lỗi khi truy vấn danh sách phiếu. Vui lòng thử lại sau hoặc liên hệ Quản trị viên nếu lỗi vẫn tiếp tục.'
    },
    CANNOT_UPDATE_LIST: {
      title: 'Không Thể Cập Nhật Danh Sách',
      description:
        'Đã xảy ra lỗi khi cập nhật danh sách phiếu. Vui lòng thử lại sau hoặc liên hệ Quản trị viên nếu lỗi vẫn tiếp tục.'
    },
    NOT_AUTHORIZED_COMMAND: {
      title: 'Không Thể Sử Dụng Nút Này',
      description: 'Bạn không phải người gửi lệnh này. Vui lòng sử dụng lệnh riêng của bạn.'
    },
    SYSTEM_ERROR: {
      title: 'Không Thể Xử Lý Yêu Cầu',
      description: 'Đã xảy ra lỗi hệ thống. Vui lòng thử lại sau.'
    }
  },

  // ============================================
  // WARNING MESSAGES
  // ============================================
  WARNINGS: {
    MISSING_ARGS_SETUP: {
      title: 'Thiếu Thông Tin',
      description:
        'Cần cung cấp ID của kênh gửi phiếu và danh mục chứa kênh phiếu để thiết lập hệ thống.'
    },
    INVALID_PAGE: {
      title: 'Trang Không Hợp Lệ',
      description: 'Số trang phải là số nguyên dương. Vui lòng kiểm tra lại và thử lại.'
    },
    INVALID_PAGE_NUMBER: {
      title: 'Trang Không Tồn Tại',
      description: totalPages =>
        `Chỉ có ${totalPages} trang. Vui lòng chọn số trang từ 1 đến ${totalPages}.`
    },
    NO_TICKETS: {
      title: 'Không Có Phiếu Nào',
      description: 'Chưa có phiếu nào trong hệ thống. Hãy bắt đầu tạo phiếu đầu tiên.'
    },
    NO_TICKETS_FILTER: {
      title: 'Không Có Phiếu Nào',
      description:
        'Chưa có phiếu nào với bộ lọc này. Hãy thử bộ lọc khác hoặc chờ phiếu mới được tạo.'
    }
  },

  // ============================================
  // SUCCESS MESSAGES - Format: ĐÃ + [verb] + [object]
  // ============================================
  SUCCESS: {
    SETUP_COMPLETE: {
      title: 'Đã Thiết Lập Hệ Thống',
      description:
        'Đã tạo embed và cấu hình hệ thống phiếu thành công. Bạn có thể bắt đầu sử dụng ngay.'
    },
    TICKET_CREATED: {
      title: 'Đã Tạo Phiếu Thành Công',
      description: ticketId =>
        `Phiếu #${ticketId} đã được tạo thành công. Vui lòng kiểm tra kênh phiếu để gửi thông tin.`
    },
    TICKET_CLOSED: {
      title: 'Đã Đóng Phiếu',
      description: ticketId => `Phiếu #${ticketId} đã được đóng thành công. Kênh phiếu đã được xóa.`
    }
  },

  // ============================================
  // INFO MESSAGES
  // ============================================
  INFO: {
    LIST_TITLE_REPORT: 'Danh Sách Báo Cáo',
    LIST_TITLE_FEEDBACK: 'Danh Sách Góp Ý'
  },

  // ============================================
  // HELP MESSAGES
  // ============================================
  HELP: {
    MAIN_TITLE: 'Hướng Dẫn Hệ Thống Phiếu',

    SECTIONS: {
      ADMIN_COMMANDS: {
        NAME: 'Lệnh Quản Trị',
        VALUE: commands =>
          commands
            .map(cmd => {
              if (cmd === 'reportsetup')
                return '`.reportsetup <channel_id> <category_id>` — Thiết lập kênh báo cáo và danh mục chứa phiếu báo cáo';
              if (cmd === 'feedbacksetup')
                return '`.feedbacksetup <channel_id> <category_id>` — Thiết lập kênh góp ý và danh mục chứa phiếu góp ý';
              if (cmd === 'reportlist')
                return '`.reportlist [page] [filter]` (`rps`) — Xem danh sách báo cáo (filter: all/open/closed)';
              if (cmd === 'feedbacklist')
                return '`.feedbacklist [page] [filter]` (`fbs`) — Xem danh sách góp ý (filter: all/open/closed)';
              if (cmd === 'closeticket')
                return '`.closeticket [ghi chú]` (`dongticket`) — Đóng phiếu và xóa kênh (chỉ dùng trong kênh phiếu)';
              return `\`.${cmd}\``;
            })
            .join('\n')
      }
    }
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
    FILTER_CLOSED: 'Đã đóng'
  },

  // ============================================
  // FIELDS (Reusable field objects)
  // ============================================
  FIELDS: {
    USAGE_REPORT_SETUP: {
      name: 'Cách dùng',
      value: '`.reportsetup <channel_id> <category_id>`',
      inline: false
    },
    EXAMPLE_REPORT_SETUP: {
      name: 'Ví dụ',
      value: '`.reportsetup 1234567890 9876543210`',
      inline: true
    },
    USAGE_FEEDBACK_SETUP: {
      name: 'Cách dùng',
      value: '`.feedbacksetup <channel_id> <category_id>`',
      inline: false
    },
    EXAMPLE_FEEDBACK_SETUP: {
      name: 'Ví dụ',
      value: '`.feedbacksetup 1234567890 9876543210`',
      inline: true
    }
  },

  // ============================================
  // EMBED CONFIGS
  // ============================================
  EMBEDS: {
    REPORT_SETUP: {
      title: 'Báo Cáo Vi Phạm',
      description:
        '- Chỉ xử lý các vấn đề xảy ra trong **VNMIXX**\n- **Không xử lý** tin nhắn riêng (DM)',
      thumbnail: 'https://c.tenor.com/GgBVIlR3cAAAAAAC/tenor.gif',
      fields: [
        {
          name: 'Yêu cầu bắt buộc:',
          value: '- Đính kèm **bằng chứng rõ ràng**\n- Tag người liên quan',
          inline: false
        },
        {
          name: 'Cách gửi bằng chứng:',
          value:
            '- Chụp ảnh **màn hình đầy đủ**, không cắt xén\n- Hoặc dán **link tin nhắn** *(Chuột phải vào tin nhắn → Copy Message Link)*',
          inline: false
        }
      ],
      footer: {
        text: 'Hành vi gửi báo cáo không có mục đích gì sẽ bị hạn chế 1 ngày'
      }
    },
    FEEDBACK_SETUP: {
      title: 'Góp Ý Cho VNMIXX',
      description:
        '- Chỉ tiếp nhận các góp ý liên quan đến **VNMIXX**\n- **Không phản hồi** các góp ý mang tính công kích, không xây dựng',
      thumbnail: 'https://c.tenor.com/qFIvuqvShl8AAAAd/tenor.gif',
      fields: [
        {
          name: 'Yêu cầu bắt buộc:',
          value:
            '- Nêu **nội dung góp ý rõ ràng, cụ thể**\n- Nếu góp ý liên quan đến ai, vui lòng **tag người liên quan** *(nếu có)*',
          inline: false
        },
        {
          name: 'Cách gửi minh họa:',
          value:
            '- Đính kèm **ảnh chụp màn hình** *(nếu cần minh họa)*\n- Hoặc dán **link tin nhắn** *(Chuột phải vào tin nhắn → Copy Message Link)*',
          inline: false
        }
      ],
      footer: {
        text: 'Hành vi gửi góp ý không có mục đích gì sẽ bị hạn chế 1 ngày'
      }
    },

    REPORT_WELCOME: {
      title: 'Cảm Ơn Bạn Đã Báo Cáo',
      description: 'Bạn hãy nhắn tin ở đây nhé để chúng mình phản hồi báo cáo của bạn.',
      thumbnail: 'https://c.tenor.com/89gpQ1yH0h0AAAAd/tenor.gif'
    },
    FEEDBACK_WELCOME: {
      title: 'Cảm Ơn Bạn Đã Đóng Góp Ý Kiến',
      description: 'Bạn hãy nhắn tin ở đây nhé để chúng mình phản hồi góp ý của bạn.',
      thumbnail: 'https://c.tenor.com/RxZNZSE8pEQAAAAd/tenor.gif'
    }
  }
};
