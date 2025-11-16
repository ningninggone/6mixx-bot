export const HELP_MESSAGES = {
  TITLES: {
    PUBLIC: 'HƯỚNG DẪN LỆNH (CÔNG KHAI)',
    ADMIN: 'HƯỚNG DẪN LỆNH (QUẢN TRỊ)'
  },
  SECTIONS: {
    GENERAL: {
      name: 'GENERAL',
      value:
        '- `help` — Hiển thị danh sách lệnh public\n' +
        '- `avatar @user` — Xem ảnh đại diện\n' +
        '- `kiss @user`, `airkiss` — Kiss người khác\n' +
        '- `..` — Gõ dấu chấm'
    },
    GREET: {
      name: 'CHÀO MỪNG',
      value:
        '- `greethelp` (aliases: `gh`, `greeth`) — Hướng dẫn chào mừng\n' +
        '- `greet hello <#kênh> <message>`\n' +
        '- `greet goodbye <#kênh> <message>`'
    },
    LOG: {
      name: 'NHẮT KÝ TIN NHẮN',
      value:
        '- `loghelp` (aliases: `lh`, `logh`) — Hướng dẫn nhật ký\n' +
        '- `log message <#kênh> <kênh1> <kênh2>,...`\n' +
        '- `log moderation <#kênh>`'
    },
    ONLYMEDIA: {
      name: 'CHỈ ẢNH/VIDEO',
      value:
        '- `onlymediahelp` (aliases: `omh`, `omhelp`) — Hướng dẫn chế độ chỉ ảnh/video\n' +
        '- `onlymedialist` (aliases: `oml`, `omlist`) — Danh sách kênh'
    },
    TICKET: {
      name: 'PHIẾU',
      value:
        '- `tickethelp` (aliases: `th`, `ticketh`) — Hướng dẫn phiếu\n' +
        '- `reportlist` (aliases: `rbl`, `reports`, `rbs`) — Danh sách báo cáo\n' +
        '- `feedbacklist` (aliases: `fbl`, `feedbacks`, `fbs`) — Danh sách góp ý'
    },
    WORDCHAIN: {
      name: 'NỐI TỪ',
      value:
        '- `wchelp` (aliases: `wch`, `wccommands`) — Hướng dẫn nối từ\n' +
        '- `wcsearch` (aliases: `wcs`, `wcfind`, `wcf`, `wctim`) `<chữ>` — Gợi ý từ'
    },
    COIN: {
      name: 'COIN ẢO',
      value:
        '- `coinhelp` (aliases: `chelp`, `coincommands`) — Hướng dẫn chi tiết\n' +
        '- `coinbalance` (aliases: `cb`, `balance`, `coins`, `tk`, `taikhoan`) `[tag]` — Xem số coin\n' +
        '- `coinleaderboard` (aliases: `clb`, `leaderboard`, `topcoin`, `rank`) `[trang]` — Bảng xếp hạng\n' +
        '- `cointransfer` (aliases: `ct`, `gui`, `transfer`, `sendcoin`, `ck`, `chuyenkhoan`, `chuyencoin`) `@user <số_coin>` — Chuyển coin\n' +
        '- `coinlog` (aliases: `clog`, `cl`, `cointransactions`, `cointhistory`, `lsgd`, `lichsugiaodich`) `[tag] [filter] [trang]` — Lịch sử giao dịch'
    },
    ADMIN_CORE: {
      name: 'QUẢN TRỊ (CƠ BẢN)',
      value:
        '- `clear` (aliases: `xoa`, `xoatinnhan`) `<số>` — Xoá tin nhắn\n' +
        '- `kick` (aliases: `da`, `duoi`) `@user [lý do]`\n' +
        '- `ban` (aliases: `cam`, `chan`, `block`) `@user [lý do]` / `unban` (aliases: `bocam`, `gocam`) `<id>`\n' +
        '- `timeout` (aliases: `to`, `mute`, `hanche`) `@user <time> [lý do]` / `untimeout` (aliases: `unmute`, `gohanche`, `removetimeout`) `@user [lý do]`\n' +
        '- `lock` (aliases: `khoakenh`, `khoa`) / `unlock` (aliases: `mokenh`, `mo`)'
    },
    ADMIN_SETUP: {
      name: 'QUẢN TRỊ (THIẾT LẬP)',
      value:
        '- `log message|moderation ...` — Thiết lập nhật ký\n' +
        '- `greet hello|goodbye ...` — Thiết lập chào mừng\n' +
        '- `statsetup` (aliases: `statssetup`, `ss`) — Thiết lập thống kê\n' +
        '- `reportsetup` (aliases: `rs`) — Thiết lập phiếu báo cáo\n' +
        '- `feedbacksetup` (aliases: `fbs`) — Thiết lập phiếu góp ý\n' +
        '- `helpadmin` (aliases: `hadm`, `had`) — Hướng dẫn lệnh quản trị\n'
    },
    COIN_ADMIN: {
      name: 'QUẢN TRỊ COIN',
      value:
        '- `coinadd` (aliases: `cadd`, `addcoin`, `themcoin`) `@user <số_coin>` — Thêm coin cho user\n' +
        '- `coinremove` (aliases: `cremove`, `removecoin`, `trucoin`) `@user <số_coin>` — Trừ coin của user\n' +
        '- `coinlog` (aliases: `clog`, `cl`, `cointransactions`, `cointhistory`, `lsgd`, `lichsugiaodich`) `@user [filter] [trang]` — Xem lịch sử giao dịch user'
    }
  }
};
