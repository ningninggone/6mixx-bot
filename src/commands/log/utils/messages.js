/**
 * Log Messages
 * Centralized messages for Log System
 */

export const LOG_MESSAGES = {
  // ============================================
  // PERMISSION MESSAGES
  // ============================================
  PERMISSIONS: {
    NO_PERMISSION: {
      TITLE: 'KHÔNG CÓ QUYỀN',
      DESCRIPTION: permissionName =>
        `Bạn không có quyền ${permissionName} để sử dụng lệnh này. Vui lòng thử lại hoặc liên hệ Quản Trị Viên.`
    }
  },

  // ============================================
  // ERROR MESSAGES
  // ============================================
  ERRORS: {
    INSUFFICIENT_PERMISSION: {
      title: 'KHÔNG THỂ THỰC HIỆN LỆNH',
      description:
        'Bạn không có quyền thực hiện lệnh này. Vui lòng liên hệ Quản trị viên để được hỗ trợ.'
    },
    INVALID_CHANNEL_TYPE: {
      title: 'LOẠI KÊNH KHÔNG HỢP LỆ',
      description:
        'Kênh phải là kênh văn bản hoặc kênh thông báo. Vui lòng chọn đúng kênh và thử lại.'
    },
    NOT_FOUND_CHANNEL: channelId => ({
      title: 'KHÔNG TÌM THẤY KÊNH',
      description: `Không tìm thấy kênh ${channelId}. Vui lòng kiểm tra lại và đảm bảo bot có quyền truy cập.`
    }),
    NOT_CONFIGURED: {
      title: 'HỆ THỐNG CHƯA ĐƯỢC THIẾT LẬP',
      description:
        'Kênh log tin nhắn chưa được cấu hình. Vui lòng dùng lệnh `.log message <#kênh>` để thiết lập.'
    },
    SYSTEM_ERROR: {
      title: 'KHÔNG THỂ XỬ LÝ YÊU CẦU',
      description: 'Đã xảy ra lỗi không mong muốn. Vui lòng thử lại sau hoặc liên hệ Quản trị viên.'
    },
    INVALID_SYNTAX: {
      title: 'KHÔNG THỂ XỬ LÝ LỆNH',
      description: prefix =>
        `Cú pháp không đúng. Hãy dùng: \`${prefix}log message <#kênh>\` hoặc \`${prefix}log moderation <#kênh>\``
    }
  },

  // ============================================
  // SUCCESS MESSAGES
  // ============================================
  SUCCESS: {
    MESSAGE_LOG_CONFIGURED: channelMention => ({
      title: 'ĐÃ THIẾT LẬP KÊNH LOG',
      description: `Đã thiết lập kênh log tin nhắn: ${channelMention}. Hệ thống sẽ ghi lại các tin nhắn bị chỉnh sửa và xóa (trừ bot).`
    }),
    MODERATION_LOG_CONFIGURED: channelMention => ({
      title: 'ĐÃ THIẾT LẬP KÊNH LOG',
      description: `Đã thiết lập kênh log moderation: ${channelMention}. Hệ thống sẽ ghi lại timeout, untimeout, kick, ban, unban.`
    })
  },

  // ============================================
  // INFO MESSAGES
  // ============================================
  INFO: {
    LIST_TITLE: 'CẤU HÌNH HỆ THỐNG LOG',
    DELETE_TITLE: 'TIN NHẮN ĐÃ BỊ XÓA',
    EDIT_TITLE: 'TIN NHẮN ĐÃ ĐƯỢC CHỈNH SỬA',
    NO_CONFIG: 'Chưa có cấu hình nào',

    FIELDS: {
      MESSAGE_LOG: 'Log Tin Nhắn',
      MODERATION_LOG: 'Log Moderation',
      LOG_CHANNEL: 'Kênh Log',
      SOURCE_CHANNELS: 'Kênh nguồn',
      ALL_CHANNELS: 'Tất cả các kênh',
      AUTHOR: 'Người dùng',
      CHANNEL: 'Kênh',
      MESSAGE_LINK: 'Liên kết tin nhắn',
      BEFORE: 'Trước khi chỉnh sửa',
      AFTER: 'Sau khi chỉnh sửa',
      CONTENT: 'Nội dung tin nhắn',
      ATTACHMENTS: 'Tệp đính kèm',
      ID: 'ID'
    }
  },

  // ============================================
  // WARNING MESSAGES
  // ============================================
  WARNINGS: {
    NO_CONFIGURATION: {
      title: 'CHƯA CÓ CẤU HÌNH',
      description: 'Chưa có kênh log nào được thiết lập. Sử dụng lệnh `.log` để cấu hình.'
    }
  },

  // ============================================
  // HELP MESSAGES
  // ============================================
  HELP: {
    TITLE: 'HƯỚNG DẪN HỆ THỐNG LOG',
    DESCRIPTION:
      'Hệ thống log ghi lại các sự kiện chỉnh sửa/xóa tin nhắn và hành động moderation (timeout, untimeout, kick, ban, unban).',

    SECTIONS: {
      ADMIN_COMMANDS: {
        NAME: 'Lệnh Quản Trị',
        VALUE: commands =>
          commands
            .map(cmd => {
              if (cmd === 'log')
                return '`.log message <kênh_log> <kênh1> <kênh2>,...` — Log chỉnh sửa/xóa tin nhắn\n`.log moderation <kênh_log>` — Log moderation toàn hệ thống (timeout, untimeout, kick, ban, unban)';
              if (cmd === 'loglist') return '`.loglist` — Xem cấu hình hệ thống log';
              return `\`.${cmd}\``;
            })
            .join('\n')
      },
      RULES: {
        NAME: 'Cách dùng',
        VALUE: prefix =>
          '1) `<kênh_log>` là kênh đích nhận log.\n' +
          '2) `message` có thể chỉ định danh sách kênh nguồn cần theo dõi (mention/ID, cho phép tách bằng dấu phẩy).\n' +
          '3) `moderation` luôn theo dõi toàn bộ hệ thống (không phân biệt kênh).\n\n' +
          '**Ví dụ:**\n' +
          `• \`${prefix}log message #logs #general #memes,123456789012345678\`\n` +
          `• \`${prefix}log moderation 987654321098765432\``
      }
    }
  }
};
