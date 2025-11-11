import { COIN_CONFIG } from '../config/coin.js';

/**
 * Centralized messages cho Coin System
 * Tổ chức tất cả embed messages, button labels theo categories
 */

export const COIN_MESSAGES = {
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
        `Bạn chỉ có **${balance}** ${COIN_CONFIG.EMOJI_VNMIXX_COIN} nhưng cần ít nhất **${required}** ${COIN_CONFIG.EMOJI_VNMIXX_COIN}`
    },
    MINIMUM_AMOUNT: {
      title: 'SỐ LƯỢNG QUÁ ÍT',
      description: minAmount =>
        `Số coin chuyển tối thiểu là **${minAmount}** ${COIN_CONFIG.EMOJI_VNMIXX_COIN}`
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
        `${target} chỉ có **${balance}** ${COIN_CONFIG.EMOJI_VNMIXX_COIN}, không thể trừ **${amount}** ${COIN_CONFIG.EMOJI_VNMIXX_COIN}`
    }
  },

  // ============================================
  // SUCCESS MESSAGES
  // ============================================
  SUCCESS: {
    BALANCE: {
      title: 'SỐ DƯ COIN',
      description: (user, balance, rank) => {
        let msg = `${user} có **${balance}** ${COIN_CONFIG.EMOJI_VNMIXX_COIN}`;
        if (rank) {
          msg += `\n🏆 Xếp hạng: **#${rank}**`;
        }
        return msg;
      }
    },
    TRANSFER: {
      title: 'CHUYỂN COIN THÀNH CÔNG',
      description: (sender, receiver, amount, fee, received) =>
        `✅ ${sender} đã chuyển **${amount}** ${COIN_CONFIG.EMOJI_VNMIXX_COIN} cho ${receiver}\n` +
        `💰 Phí: **${fee}** ${COIN_CONFIG.EMOJI_VNMIXX_COIN}\n` +
        `📨 ${receiver} nhận được: **${received}** ${COIN_CONFIG.EMOJI_VNMIXX_COIN}`
    },
    ADMIN_ADD: {
      title: 'THÊM COIN THÀNH CÔNG',
      description: (target, amount, newBalance) =>
        `✅ Đã thêm **${amount}** ${COIN_CONFIG.EMOJI_VNMIXX_COIN} cho ${target}\n` +
        `💰 Số dư mới: **${newBalance}** ${COIN_CONFIG.EMOJI_VNMIXX_COIN}`
    },
    ADMIN_REMOVE: {
      title: 'TRỪ COIN THÀNH CÔNG',
      description: (target, amount, newBalance) =>
        `✅ Đã trừ **${amount}** ${COIN_CONFIG.EMOJI_VNMIXX_COIN} của ${target}\n` +
        `💰 Số dư mới: **${newBalance}** ${COIN_CONFIG.EMOJI_VNMIXX_COIN}`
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
    LEADERBOARD_EMPTY_PAGE: 'Không có dữ liệu cho trang này.'
  },

  // ============================================
  // HELP MESSAGES
  // ============================================
  HELP: {
    MAIN_TITLE: 'HƯỚNG DẪN HỆ THỐNG COIN',
    MAIN_DESCRIPTION:
      'Hệ thống coin thưởng cho việc chat, chơi game và tham gia cộng đồng. Sử dụng coin để trao đổi và tương tác!',

    SECTIONS: {
      MECHANISM: {
        NAME: 'CÁCH NHẬN COIN',
        VALUE:
          '**💬 Từ Chat:**\n' +
          `• Chat thường: **${COIN_CONFIG.COIN_AMOUNT_MIN}-${COIN_CONFIG.COIN_AMOUNT_MAX} coin** ngẫu nhiên\n` +
          `• Kênh đặc biệt: **${COIN_CONFIG.SPECIAL_CHANNEL_BONUS} coin** cố định\n` +
          `• Kênh premium: **${COIN_CONFIG.PREMIUM_CHANNEL_MIN}-${COIN_CONFIG.PREMIUM_CHANNEL_MAX} coin** ngẫu nhiên\n` +
          `• Cooldown: **${Math.floor(COIN_CONFIG.COOLDOWN_MS / 60000)} phút** giữa các lần nhận\n\n` +
          '**🎮 Từ Game WordChain:**\n' +
          '• **+100 coin** mỗi từ nối được\n' +
          '• **+1000 coin** cho người thắng\n' +
          '• **-100 coin** mỗi lần search\n\n' +
          '**📝 Từ Confession:**\n' +
          `• **+${COIN_CONFIG.CONFESSION_APPROVE_REWARD} coin** khi confession được duyệt\n\n` +
          '**⚠️ Lưu ý:**\n' +
          '• Không tính tin nhắn command (bắt đầu bằng `.`)\n' +
          '• Không tính kênh và role bị loại trừ\n' +
          '• Nhiều user có thể nhận coin cùng lúc'
      },
      COMMANDS: {
        NAME: 'LỆNH CƠ BẢN',
        VALUE:
          '**Xem thông tin:**\n' +
          '• `.coinbalance` — Xem coin và rank của bạn\n' +
          '• `.coinleaderboard` — Bảng xếp hạng coin\n' +
          '• `.coinlog` — Lịch sử giao dịch\n\n' +
          '**Trao đổi:**\n' +
          `• \`.cointransfer @user 100\` — Chuyển coin (phí ${COIN_CONFIG.TRANSFER_FEE_PERCENT}%)\n` +
          '• `.coinbalance @user` — Xem coin của người khác (chỉ admin)'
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
          '• `.coinadd @user 500` — Thêm coin cho user\n' +
          '• `.coinremove @user 100` — Trừ coin của user\n' +
          `• \`.coinspecial add #kênh\` — Thêm kênh đặc biệt (${COIN_CONFIG.SPECIAL_CHANNEL_BONUS} coin)\n` +
          '• `.coinspecial remove #kênh` — Xóa kênh đặc biệt\n' +
          '• `.coinspecial list` — Xem kênh đặc biệt\n' +
          '• `.coinsetup exclude channel #kênh` — Loại trừ kênh\n' +
          '• `.coinsetup exclude role @role` — Loại trừ role\n' +
          '• `.coinsetup list` — Xem cấu hình hiện tại'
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
        '**Cách dùng:** `.cointransfer @user <số_coin>`\n\n' +
        '**Ví dụ:** `.cointransfer @user 100`\n' +
        `**Phí chuyển:** ${COIN_CONFIG.TRANSFER_FEE_PERCENT}% (làm tròn xuống)`
    },
    ADMIN_ADD_SYNTAX: {
      title: 'CÚ PHÁP SAI',
      description:
        '**Cách dùng:** `.coinadd @user <số_coin>`\n\n' + '**Ví dụ:** `.coinadd @user 500`'
    },
    ADMIN_REMOVE_SYNTAX: {
      title: 'CÚ PHÁP SAI',
      description:
        '**Cách dùng:** `.coinremove @user <số_coin>`\n\n' + '**Ví dụ:** `.coinremove @user 100`'
    },
    ADMIN_SETUP_SYNTAX: {
      title: 'CÚ PHÁP SAI',
      description:
        '**Cách dùng:**\n' +
        '• `.coinsetup exclude channel <#kênh1> <#kênh2>...` — Loại trừ kênh\n' +
        '• `.coinsetup exclude role <@role1> <@role2>...` — Loại trừ role\n' +
        '• `.coinsetup remove channel <#kênh1> <#kênh2>...` — Bỏ loại trừ kênh\n' +
        '• `.coinsetup remove role <@role1> <@role2>...` — Bỏ loại trừ role\n' +
        '• `.coinsetup list` — Xem danh sách loại trừ hiện tại'
    }
  },

  // ============================================
  // ADMIN INFO MESSAGES
  // ============================================
  ADMIN_INFO: {
    EXCLUDED_CHANNELS: {
      title: 'KÊNH LOẠI TRỪ COIN',
      description: channels =>
        channels.length > 0
          ? `Các kênh sau **không** được cộng coin khi chat:\n${channels.map(id => `<#${id}>`).join(', ')}`
          : 'Không có kênh nào bị loại trừ.'
    },
    EXCLUDED_ROLES: {
      title: 'ROLE LOẠI TRỪ COIN',
      description: roles =>
        roles.length > 0
          ? `Các role sau **không** được cộng coin khi chat:\n${roles.map(id => `<@&${id}>`).join(', ')}`
          : 'Không có role nào bị loại trừ.'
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
