/**
 * Greet Messages
 * Centralized messages for Greet System
 */

export const GREET_MESSAGES = {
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
    PERMISSION: {
      title: 'KHÔNG THỂ THỰC HIỆN LỆNH',
      description: 'Bạn không có quyền thực hiện lệnh này. Vui lòng liên hệ Quản trị viên.'
    },
    INVALID_CHANNEL: {
      title: 'KHÔNG THỂ THIẾT LẬP',
      description: 'Kênh không hợp lệ. Vui lòng chọn kênh văn bản/thông báo và thử lại.'
    },
    NOT_FOUND_CHANNEL: id => ({
      title: 'KHÔNG TÌM THẤY KÊNH',
      description: `Không tìm thấy kênh với ID: \`${id}\`.`
    }),
    SYSTEM: {
      title: 'KHÔNG THỂ XỬ LÝ YÊU CẦU',
      description: 'Đã xảy ra lỗi không mong muốn. Vui lòng thử lại sau hoặc liên hệ Quản trị viên.'
    },
    INVALID_SYNTAX: prefix => ({
      title: 'KHÔNG THỂ XỬ LÝ LỆNH',
      description: `Cú pháp không đúng. Hãy dùng: \`${prefix}greet hello <#kênh>\` hoặc \`${prefix}greet goodbye <#kênh>\``
    })
  },

  // ============================================
  // SUCCESS MESSAGES
  // ============================================
  SUCCESS: {
    HELLO_SET: mention => ({
      title: 'ĐÃ THIẾT LẬP KÊNH CHÀO MỪNG',
      description: `Kênh chào mừng: ${mention}.`
    }),
    GOODBYE_SET: mention => ({
      title: 'ĐÃ THIẾT LẬP KÊNH TẠM BIỆT',
      description: `Kênh tạm biệt: ${mention}.`
    })
  },

  // ============================================
  // INFO MESSAGES
  // ============================================
  INFO: {
    LIST_TITLE: 'CẤU HÌNH HỆ THỐNG GREET',
    NO_CONFIG: 'Chưa có cấu hình nào',

    FIELDS: {
      HELLO_GREETING: 'Chào Mừng (Hello)',
      GOODBYE_GREETING: 'Tạm Biệt (Goodbye)',
      CHANNEL: 'Kênh',
      MESSAGE: 'Thông điệp',
      DEFAULT_MESSAGE: 'Thông điệp mặc định'
    }
  },

  // ============================================
  // WARNING MESSAGES
  // ============================================
  WARNINGS: {
    NO_CONFIGURATION: {
      title: 'CHƯA CÓ CẤU HÌNH',
      description: 'Chưa có kênh greet nào được thiết lập. Sử dụng lệnh `.greet` để cấu hình.'
    }
  },

  // ============================================
  // HELP MESSAGES
  // ============================================
  HELP: {
    TITLE: 'HƯỚNG DẪN HỆ THỐNG GREET',
    DESCRIPTION: 'Hệ thống greet gửi thông báo khi thành viên tham gia hoặc rời server.',

    SECTIONS: {
      ADMIN_COMMANDS: {
        NAME: 'Lệnh Quản Trị',
        VALUE: commands =>
          commands
            .map(cmd => {
              if (cmd === 'greet')
                return '`.greet hello <kênh_log> <message>` — Thiết lập kênh + thông điệp chào mừng\n`.greet goodbye <kênh_log> <message>` — Thiết lập kênh + thông điệp tạm biệt';
              if (cmd === 'greetlist') return '`.greetlist` — Xem cấu hình hệ thống greet';
              return `\`.${cmd}\``;
            })
            .join('\n')
      },
      RULES: {
        NAME: 'Cách dùng',
        VALUE: prefix =>
          '1) `<message>` có thể dùng placeholder `<tag>` để mention thành viên.\n' +
          '2) Ví dụ: `Bạn <tag> vừa tham gia máy chủ.`\n\n' +
          '**Ví dụ:**\n' +
          `• \`${prefix}greet hello #chao-mung Bạn <tag> vừa tham gia máy chủ.\`\n` +
          `• \`${prefix}greet goodbye #tam-biet <tag> vừa rời khỏi máy chủ\``
      }
    }
  },

  // ============================================
  // DEFAULT TEMPLATES
  // ============================================
  TEMPLATES: {
    HELLO: userId => `<@${userId}> vừa hạ cánh thành công.`,
    GOODBYE: userId => `<@${userId}> vừa rời khỏi máy chủ`
  }
};
