import { COIN_CONFIG } from './config.js';

/**
 * Centralized messages cho Coin System
 * Tổ chức tất cả embed messages, button labels theo categories
 */

export const COIN_MESSAGES = {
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
    PERMISSION_DENIED: {
      title: 'KHÔNG ĐỦ QUYỀN',
      description: 'Chỉ Quản trị viên mới có thể sử dụng lệnh này.'
    },
    DATABASE_ERROR: {
      title: 'LỖI CƠ SỞ DỮ LIỆU',
      description: 'Có lỗi khi xử lý dữ liệu. Vui lòng thử lại sau.'
    },
    UNKNOWN_ERROR: {
      title: 'LỖI KHÔNG XÁC ĐỊNH',
      description: 'Có lỗi không xác định xảy ra. Vui lòng liên hệ Quản trị viên.'
    }
  },

  // ============================================
  // WARNING MESSAGES
  // ============================================
  WARNINGS: {
    INSUFFICIENT_BALANCE: {
      title: 'KHÔNG ĐỦ COIN',
      description: (balance, required) =>
        `Bạn chỉ có **${balance}** ${COIN_CONFIG.EMOJI_MIXX_COIN} nhưng cần ít nhất **${required}** ${COIN_CONFIG.EMOJI_MIXX_COIN}`
    },
    MINIMUM_AMOUNT: {
      title: 'SỐ LƯỢNG QUÁ ÍT',
      description: minAmount =>
        `Số coin chuyển tối thiểu là **${minAmount}** ${COIN_CONFIG.EMOJI_MIXX_COIN}`
    },
    INVALID_AMOUNT: {
      title: 'SỐ LƯỢNG KHÔNG HỢP LỆ',
      description: 'Số coin phải là số dương.'
    },
    SAME_USER: {
      title: 'KHÔNG THỂ TỰ CHUYỂN CHO MÌNH',
      description: 'Bạn không thể chuyển coin cho chính mình.'
    },
    USER_NOT_FOUND: {
      title: 'NGƯỜI NHẬN KHÔNG TỒN TẠI',
      description: 'Người dùng này chưa có tài khoản coin.'
    },
    INSUFFICIENT_BALANCE_REMOVE: {
      title: 'KHÔNG ĐỦ COIN ĐỂ TRỪ',
      description: (target, balance, amount) =>
        `${target} chỉ có **${balance}** ${COIN_CONFIG.EMOJI_MIXX_COIN}, không thể trừ **${amount}** ${COIN_CONFIG.EMOJI_MIXX_COIN}`
    }
  },

  // ============================================
  // SUCCESS MESSAGES
  // ============================================
  SUCCESS: {
    BALANCE: {
      title: 'SỐ DƯ COIN',
      description: (user, balance, rank) => {
        let msg = `${user} có **${balance}** ${COIN_CONFIG.EMOJI_MIXX_COIN}`;
        if (rank) {
          msg += `\n🏆 Xếp hạng: **#${rank}**`;
        }
        return msg;
      }
    },
    TRANSFER: {
      title: 'CHUYỂN COIN THÀNH CÔNG',
      description: (sender, receiver, amount) =>
        `✅ ${sender} đã chuyển **${amount}** ${COIN_CONFIG.EMOJI_MIXX_COIN} cho ${receiver}`
    },
    ADMIN_ADD: {
      title: 'THÊM COIN THÀNH CÔNG',
      description: (target, amount, newBalance) =>
        `✅ Đã thêm **${amount}** ${COIN_CONFIG.EMOJI_MIXX_COIN} cho ${target}\n` +
        `💰 Số dư mới: **${newBalance}** ${COIN_CONFIG.EMOJI_MIXX_COIN}`
    },
    ADMIN_REMOVE: {
      title: 'TRỪ COIN THÀNH CÔNG',
      description: (target, amount, newBalance) =>
        `✅ Đã trừ **${amount}** ${COIN_CONFIG.EMOJI_MIXX_COIN} của ${target}\n` +
        `💰 Số dư mới: **${newBalance}** ${COIN_CONFIG.EMOJI_MIXX_COIN}`
    },
    ADMIN_SETUP: {
      title: 'CẤU HÌNH COIN THÀNH CÔNG',
      description: 'Đã cập nhật cấu hình coin cho server.'
    }
  },

  // ============================================
  // INFO MESSAGES
  // ============================================
  INFO: {
    LEADERBOARD_TITLE: 'TOP NGƯỜI DÙNG CÓ NHIỀU COIN NHẤT',
    LEADERBOARD_NO_USERS: 'Chưa có ai có coin cả 💸',
    LEADERBOARD_PAGE: (page, totalPages) => `Trang **${page}**/${totalPages}`,
    LEADERBOARD_EMPTY_PAGE: 'Không có dữ liệu cho trang này.',
    BALO: {
      EMPTY_TITLE: '🎒 BALO TRỐNG',
      EMPTY_DESCRIPTION_NO_ACCOUNT:
        'Bạn chưa có tài khoản coin. Hãy chat để nhận coin và bắt đầu mua album!',
      EMPTY_DESCRIPTION_WITH_ACCOUNT: (balance, emoji) =>
        `Bạn chưa mua album nào!\n\n` +
        `**Số dư hiện tại:** ${balance.toLocaleString()} ${emoji}\n\n` +
        `💡 Dùng lệnh \`.shop\` để xem danh sách album có thể mua!`,
      TITLE: username => `🎒 BALO CỦA ${username}`,
      STATS_FIELD_NAME: '📊 Thống kê',
      STATS_FIELD_VALUE: (totalAlbums, totalValue, emoji, balance) =>
        `**Tổng số album:** ${totalAlbums}/8\n` +
        `**Tổng giá trị:** ${totalValue.toLocaleString()} ${emoji}\n` +
        `**Số dư hiện tại:** ${balance.toLocaleString()} ${emoji}`,
      FOOTER_COMPLETED: 'Bạn đã sưu tập đủ tất cả album! 🎉',
      FOOTER_INCOMPLETE: 'Dùng .shop để xem thêm album!',
      BUY_GUIDE: {
        NAME: '🛒 Cách mua album',
        VALUE:
          '• Xem cửa hàng: `.shop`\n• Mua album: `.buy <ID_ALBUM>`\n• Ví dụ: `.buy NMXX_ADM_22`'
      },
      SHOP: {
        TITLE: 'CỬA HÀNG ALBUM',
        DESCRIPTION: albumList =>
          `Mua album để sưu tập và nhận role đặc biệt!\n\n` +
          `**DANH SÁCH ALBUM**\n` +
          `${albumList}\n\n` +
          `**Cách mua:**\n` +
          `• Sử dụng lệnh \`.buy <ID_ALBUM>\`\n` +
          `• Ví dụ: \`.buy NMXX_ADM_22\`\n\n` +
          `**Phần thưởng:**\n` +
          `• Mỗi album bạn mua sẽ giúp bạn nhận role đặc biệt\n` +
          `• Càng nhiều album, role càng cao cấp!`,
        NOTES_FIELD: {
          NAME: 'Lưu ý',
          VALUE:
            '• Mỗi album chỉ mua được 1 lần\n' +
            '• Bạn có thể sở hữu tất cả các album\n' +
            '• Role sẽ tự động cập nhật khi bạn mua thêm album'
        },
        ERROR: {
          TITLE: 'LỖI',
          DESCRIPTION: 'Không thể tải cửa hàng. Vui lòng thử lại sau.'
        }
      },
      BUY: {
        MISSING_INFO: {
          TITLE: 'THIẾU THÔNG TIN',
          DESCRIPTION:
            '**Cách dùng:** `.buy <ID_ALBUM>`\n\n' +
            '**Ví dụ:** `.buy NMXX_ADM_22`\n\n' +
            '💡 Dùng lệnh `.shop` để xem danh sách album và ID!'
        },
        ALBUM_NOT_FOUND: {
          TITLE: 'ALBUM KHÔNG TỒN TẠI',
          DESCRIPTION: albumId =>
            `Không tìm thấy album với ID **${albumId}**\n\n` +
            '💡 Dùng lệnh `.shop` để xem danh sách album có sẵn!'
        },
        ALREADY_OWNED: {
          TITLE: 'ĐÃ SỞ HỮU ALBUM',
          DESCRIPTION: albumName => `Bạn đã sở hữu album **${albumName}** rồi!`
        },
        INSUFFICIENT_BALANCE: {
          TITLE: 'KHÔNG ĐỦ COIN',
          DESCRIPTION: (required, currentBalance, shortBy) =>
            `Bạn cần **${required}** ${COIN_CONFIG.EMOJI_MIXX_COIN} để mua album này\n` +
            `Số dư hiện tại: **${currentBalance}** ${COIN_CONFIG.EMOJI_MIXX_COIN}\n` +
            `Còn thiếu: **${shortBy}** ${COIN_CONFIG.EMOJI_MIXX_COIN}`
        },
        USER_NOT_FOUND: {
          TITLE: 'TÀI KHOẢN KHÔNG TỒN TẠI',
          DESCRIPTION: 'Bạn chưa có tài khoản coin. Hãy chat để nhận coin!'
        },
        SUCCESS: {
          TITLE: '✅ MUA ALBUM THÀNH CÔNG',
          DESCRIPTION: (user, albumName) =>
            `Chúc mừng ${user}! Bạn đã mua thành công album **${albumName}**!`,
          ALBUM_FIELD: '💿 Album đã mua',
          BALANCE_FIELD: '💰 Số dư còn lại',
          TOTAL_ALBUMS_FIELD: '📀 Tổng số album',
          ROLE_FIELD: '🎁 Role nhận được'
        },
        ERROR: {
          TITLE: 'LỖI',
          DESCRIPTION: 'Có lỗi không xác định xảy ra. Vui lòng thử lại sau.'
        }
      },
      COINBALANCE: {
        PERMISSION_DENIED: {
          TITLE: '❌ KHÔNG ĐỦ QUYỀN',
          DESCRIPTION: 'Chỉ Quản trị viên mới có thể xem coin của người khác.'
        },
        TITLE: 'THÔNG TIN TÀI KHOẢN',
        USERNAME_FIELD: 'Họ và tên:',
        BALANCE_FIELD: 'Số dư hiện tại:',
        RANK_FIELD: 'Xếp hạng'
      },
      COINLOG: {
        INVALID_PAGE: {
          TITLE: 'Trang không hợp lệ',
          DESCRIPTION: 'Số trang phải lớn hơn 0.'
        },
        NO_TRANSACTIONS: {
          TITLE: 'Không có giao dịch',
          DESCRIPTION: (isSelf, targetUserId) =>
            isSelf
              ? 'Bạn chưa có giao dịch coin nào.'
              : `<@${targetUserId}> chưa có giao dịch coin nào.`
        },
        PAGE_NOT_FOUND: {
          TITLE: 'Trang không tồn tại',
          DESCRIPTION: totalPages => `Chỉ có ${totalPages} trang.`
        },
        TITLE: username => `📊 Lịch sử giao dịch ${username}`,
        FILTER_TEXT: filter =>
          filter === 'all' ? 'Tất cả' : filter === 'incoming' ? 'Nhận vào' : 'Chuyển đi'
      }
    }
  },

  // ============================================
  // HELP MESSAGES
  // ============================================
  HELP: {
    MAIN_TITLE: 'HƯỚNG DẪN HỆ THỐNG COIN',
    MAIN_DESCRIPTION:
      'Hệ thống coin thưởng cho việc chat, chơi game và tham gia cộng đồng. Sử dụng coin để trao đổi và tương tác!',
    COMMAND_ERROR: {
      TITLE: 'LỖI',
      DESCRIPTION: 'Không thể tải danh sách lệnh. Vui lòng thử lại sau.'
    },

    SECTIONS: {
      MECHANISM: {
        NAME: 'CÁCH NHẬN COIN',
        VALUE:
          '**🎮 Từ Game WordChain:**\n' +
          '• **+100 coin** mỗi từ nối được\n' +
          '• **+1000 coin** cho người thắng\n' +
          '• **-100 coin** mỗi lần search\n\n' +
          '**📝 Từ Confession:**\n' +
          `• **+${COIN_CONFIG.CONFESSION_APPROVE_REWARD} coin** khi confession được duyệt\n\n` +
          '**💸 Chuyển coin:**\n' +
          '• Chuyển coin cho người khác\n\n' +
          '**🛒 Shop:**\n' +
          '• Mua album để nhận role đặc biệt\n\n' +
          '**⚠️ Lưu ý:**\n' +
          '• Chat thường không được log transaction\n' +
          '• Chỉ log các giao dịch quan trọng như game, transfer, shop'
      },
      COMMANDS: {
        NAME: 'LỆNH CƠ BẢN',
        VALUE:
          '**Xem thông tin:**\n' +
          '• `.coinbalance` (aliases: `cb`, `balance`, `coins`, `tk`, `taikhoan`) — Xem coin và rank của bạn\n' +
          '• `.coinleaderboard` (aliases: `clb`, `leaderboard`, `topcoin`, `rank`) — Bảng xếp hạng coin\n' +
          '• `.coinlog` (aliases: `clog`, `cl`, `cointransactions`, `cointhistory`, `lsgd`, `lichsugiaodich`) — Lịch sử giao dịch (transfer, game, shop, admin)\n\n' +
          '**Trao đổi:**\n' +
          '• `.cointransfer` (aliases: `ct`, `gui`, `transfer`, `sendcoin`, `ck`, `chuyenkhoan`, `chuyencoin`) `@user 100` — Chuyển coin\n' +
          '• `.coinbalance @user` — Xem coin của người khác (chỉ admin)\n\n' +
          '**Cửa hàng:**\n' +
          '• `.shop` (aliases: `s`, `muahang`, `store`, `cuahang`, `ch`) — Xem cửa hàng album\n' +
          '• `.buy` (aliases: `mua`, `purchase`) `<ID_ALBUM>` — Mua album\n' +
          '• `.balo` (aliases: `bag`, `inventory`, `inv`, `collection`, `tui`) — Xem balo và album đã sưu tập'
      },
      PURPOSE: {
        NAME: 'MỤC ĐÍCH COIN',
        VALUE:
          'Coin là hệ thống thưởng cho sự tham gia và tương tác trong server:\n\n' +
          '**🎯 Mục đích:**\n' +
          '• Khuyến khích chat và tham gia cộng đồng\n' +
          '• Thưởng cho người chiến thắng game\n' +
          '• Trao đổi và tương tác giữa members\n' +
          '• Theo dõi đóng góp của từng thành viên\n\n' +
          '**💡 Lời khuyên:**\n' +
          '• Chat thường xuyên để nhận coin\n' +
          '• Tham gia WordChain để nhận thưởng lớn\n' +
          '• Chia sẻ confession để nhận 5000 coin\n' +
          '• Kiểm tra rank của bạn trên leaderboard!'
      },
      ADMIN: {
        NAME: 'LỆNH QUẢN TRỊ',
        VALUE:
          '• `.coinadd` (aliases: `cadd`, `addcoin`, `themcoin`) `@user 500` — Thêm coin cho user\n' +
          '• `.coinremove` (aliases: `cremove`, `removecoin`, `trucoin`) `@user 100` — Trừ coin của user\n' +
          '• `.coinbalance @user` — Xem coin của người khác\n'
      }
    }
  },

  // ============================================
  // VALIDATION MESSAGES
  // ============================================
  VALIDATION: {
    TRANSFER_SYNTAX: {
      title: 'CÚ PHÁP SAI',
      description:
        '**Cách dùng:** `.cointransfer` (aliases: `ct`, `gui`, `transfer`, `sendcoin`, `ck`, `chuyenkhoan`, `chuyencoin`) `@user <số_coin>`\n\n' +
        '**Ví dụ:** `.cointransfer @user 100` hoặc `.gui @user 100`'
    },
    ADMIN_ADD_SYNTAX: {
      title: 'CÚ PHÁP SAI',
      description:
        '**Cách dùng:** `.coinadd` (aliases: `cadd`, `addcoin`, `themcoin`) `@user <số_coin>`\n\n' +
        '**Ví dụ:** `.coinadd @user 500` hoặc `.themcoin @user 500`'
    },
    ADMIN_REMOVE_SYNTAX: {
      title: 'CÚ PHÁP SAI',
      description:
        '**Cách dùng:** `.coinremove` (aliases: `cremove`, `removecoin`, `trucoin`) `@user <số_coin>`\n\n' +
        '**Ví dụ:** `.coinremove @user 100` hoặc `.trucoin @user 100`'
    }
  },

  // ============================================
  // BUTTON LABELS
  // ============================================
  BUTTON_LABELS: {
    FIRST: '⏪ Đầu',
    PREV: '⬅️ Trước',
    NEXT: 'Tiếp ➡️',
    LAST: 'Cuối ⏩'
  },

  // ============================================
  // TRANSACTION LOG FILTERS
  // ============================================
  LOG_FILTERS: {
    ALL: 'TẤT CẢ',
    INCOMING: 'NHẬN VÀO',
    OUTGOING: 'CHUYỂN ĐI'
  }
};
