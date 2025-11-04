export const HELP_MESSAGES = {
  TITLES: {
    PUBLIC: 'HƯỚNG DẪN LỆNH (CÔNG KHAI)',
    ADMIN: 'HƯỚNG DẪN LỆNH (QUẢN TRỊ)',
  },
  SECTIONS: {
    GENERAL: {
      name: 'GENERAL',
      value:
        '- `help` — Hiển thị danh sách lệnh public\n' +
        '- `avatar @user` — Xem ảnh đại diện\n' +
        '- `kiss @user`, `airkiss`\n' +
        '- `..` — Gõ dấu chấm',
    },
    GREET: {
      name: 'CHÀO MỪNG',
      value:
        '- `greethelp` — Hướng dẫn chào mừng\n' +
        '- `greet hello <#kênh> <message>`\n' +
        '- `greet goodbye <#kênh> <message>`',
    },
    LOG: {
      name: 'NHẮT KÝ TIN NHẮN',
      value:
        '- `loghelp` — Hướng dẫn nhật ký\n' +
        '- `log message <#kênh> <kênh1> <kênh2>,...`\n' +
        '- `log moderation <#kênh>`',
    },
    ONLYMEDIA: {
      name: 'CHỈ ẢNH/VIDEO',
      value:
        '- `onlymediahelp` — Hướng dẫn chế độ chỉ ảnh/video\n' +
        '- `onlymedialist` — Danh sách kênh',
    },
    TICKET: {
      name: 'PHIẾU',
      value:
        '- `tickethelp` — Hướng dẫn phiếu\n' +
        '- `reportlist`, `feedbacklist`',
    },
    WORDCHAIN: {
      name: 'NỐI TỪ',
      value:
        '- `wchelp` — Hướng dẫn nối từ\n' +
        '- `wcsearch <chữ>` — Gợi ý từ',
    },
    ADMIN_CORE: {
      name: 'QUẢN TRỊ (CƠ BẢN)',
      value:
        '- `clear <số>` — Xoá tin nhắn\n' +
        '- `kick @user [lý do]`\n' +
        '- `ban @user [lý do]` / `unban <id>`\n' +
        '- `timeout @user <time> [lý do]` / `untimeout @user [lý do]`\n' +
        '- `lock` / `unlock`',
    },
    ADMIN_SETUP: {
      name: 'QUẢN TRỊ (THIẾT LẬP)',
      value:
        '- `log message|moderation ...` — Thiết lập nhật ký\n' +
        '- `greet hello|goodbye ...` — Thiết lập chào mừng\n' +
        '- `statsetup ...` — Thiết lập thống kê\n' +
        '- `reportsetup ...`, `feedbacksetup ...` — Thiết lập phiếu',
    },
  },
};


