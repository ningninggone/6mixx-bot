export const HELP_MESSAGES = {
  TITLES: {
    PUBLIC: 'HƯỚNG DẪN LỆNH (PUBLIC)',
    ADMIN: 'HƯỚNG DẪN LỆNH (ADMIN)',
  },
  SECTIONS: {
    GENERAL: {
      name: 'GENERAL',
      value:
        '- `help` — Hiển thị danh sách lệnh public\n' +
        '- `avatar @user` — Xem avatar\n' +
        '- `kiss @user`, `airkiss`\n' +
        '- `..` — Gõ dấu chấm',
    },
    GREET: {
      name: 'GREET',
      value:
        '- `greethelp` — Hướng dẫn greet\n' +
        '- `greet hello <#kênh> <message>`\n' +
        '- `greet goodbye <#kênh> <message>`',
    },
    LOG: {
      name: 'LOG TIN NHẮN',
      value:
        '- `loghelp` — Hướng dẫn log\n' +
        '- `log message <#kênh> <kênh1> <kênh2>,...`\n' +
        '- `log moderation <#kênh>`',
    },
    ONLYMEDIA: {
      name: 'ONLYMEDIA',
      value:
        '- `onlymediahelp` — Hướng dẫn chế độ chỉ media\n' +
        '- `onlymedialist` — Danh sách kênh',
    },
    TICKET: {
      name: 'TICKET',
      value:
        '- `tickethelp` — Hướng dẫn ticket\n' +
        '- `reportlist`, `feedbacklist`',
    },
    WORDCHAIN: {
      name: 'WORDCHAIN',
      value:
        '- `wchelp` — Hướng dẫn nối từ\n' +
        '- `wcsearch <chữ>` — Gợi ý từ',
    },
    ADMIN_CORE: {
      name: 'ADMIN (CORE)',
      value:
        '- `clear <số>` — Xoá tin nhắn\n' +
        '- `kick @user [lý do]`\n' +
        '- `ban @user [lý do]` / `unban <id>`\n' +
        '- `timeout @user <time> [lý do]` / `untimeout @user [lý do]`\n' +
        '- `lock` / `unlock`',
    },
    ADMIN_SETUP: {
      name: 'ADMIN (SETUP)',
      value:
        '- `log message|moderation ...` — Thiết lập log\n' +
        '- `greet hello|goodbye ...` — Thiết lập greet\n' +
        '- `statsetup ...` — Thiết lập stat\n' +
        '- `reportsetup ...`, `feedbacksetup ...` — Thiết lập ticket',
    },
  },
};


