import { COIN_CONFIG } from '../config/coin.js';

export const COIN_MESSAGES = {
  TITLES: {
    BALANCE: 'SỐ DƯ COIN',
    LEADERBOARD: 'BẢNG XẾP HẠNG COIN',
    TRANSFER: 'CHUYỂN COIN',
    ADMIN_ADD: 'THÊM COIN',
    ADMIN_REMOVE: 'TRỪ COIN',
    ADMIN_SETUP: 'CẤU HÌNH COIN'
  },

  BALANCE: {
    SUCCESS: {
      TITLE: 'SỐ DƯ COIN',
      DESCRIPTION: (user, balance) => `${user} có **${balance}** ${COIN_CONFIG.EMOJI_VNMIXX_COIN}`
    },
    USER_NOT_FOUND: {
      TITLE: 'NGƯỜI DÙNG KHÔNG TỒN TẠI',
      DESCRIPTION: 'Không tìm thấy người dùng trong hệ thống coin.'
    }
  },

  LEADERBOARD: {
    SUCCESS: {
      TITLE: 'TOP NGƯỜI DÙNG CÓ NHIỀU COIN NHẤT',
      DESCRIPTION: (page, totalPages) => `Trang **${page}**/${totalPages}`,
      FIELD_NAME: (rank, user) => `#${rank} ${user}`,
      FIELD_VALUE: (coins) => `${coins} ${COIN_CONFIG.EMOJI_VNMIXX_COIN}`,
      NO_USERS: 'Chưa có ai có coin cả 💸'
    },
    EMPTY_PAGE: {
      TITLE: 'TRANG TRỐNG',
      DESCRIPTION: 'Không có dữ liệu cho trang này.'
    }
  },

  TRANSFER: {
    SUCCESS: {
      TITLE: 'CHUYỂN COIN THÀNH CÔNG',
      DESCRIPTION: (sender, receiver, amount, fee, received) =>
        `✅ ${sender} đã chuyển **${amount}** ${COIN_CONFIG.EMOJI_VNMIXX_COIN} cho ${receiver}\n` +
        `💰 Phí: **${fee}** ${COIN_CONFIG.EMOJI_VNMIXX_COIN}\n` +
        `📨 ${receiver} nhận được: **${received}** ${COIN_CONFIG.EMOJI_VNMIXX_COIN}`
    },
    INSUFFICIENT_BALANCE: {
      TITLE: 'KHÔNG ĐỦ COIN',
      DESCRIPTION: (balance, required) =>
        `Bạn chỉ có **${balance}** ${COIN_CONFIG.EMOJI_VNMIXX_COIN} nhưng cần ít nhất **${required}** ${COIN_CONFIG.EMOJI_VNMIXX_COIN}`
    },
    MINIMUM_AMOUNT: {
      TITLE: 'SỐ LƯỢNG QUÁ ÍT',
      DESCRIPTION: (minAmount) =>
        `Số coin chuyển tối thiểu là **${minAmount}** ${COIN_CONFIG.EMOJI_VNMIXX_COIN}`
    },
    INVALID_AMOUNT: {
      TITLE: 'SỐ LƯỢNG KHÔNG HỢP LỆ',
      DESCRIPTION: 'Số coin phải là số dương.'
    },
    SAME_USER: {
      TITLE: 'KHÔNG THỂ TỰ CHUYỂN CHO MÌNH',
      DESCRIPTION: 'Bạn không thể chuyển coin cho chính mình.'
    },
    USER_NOT_FOUND: {
      TITLE: 'NGƯỜI NHẬN KHÔNG TỒN TẠI',
      DESCRIPTION: 'Người dùng này chưa có tài khoản coin.'
    },
    VALIDATION: {
      TITLE: 'CÚ PHÁP SAI',
      DESCRIPTION:
        `**Cách dùng:** \`.cointransfer @user <số_coin>\`\n\n` +
        `**Ví dụ:** \`.cointransfer @user 100\`\n` +
        `**Phí chuyển:** ${COIN_CONFIG.TRANSFER_FEE_PERCENT}% (làm tròn xuống)`
    }
  },

  ADMIN_ADD: {
    SUCCESS: {
      TITLE: 'THÊM COIN THÀNH CÔNG',
      DESCRIPTION: (target, amount, newBalance) =>
        `✅ Đã thêm **${amount}** ${COIN_CONFIG.EMOJI_VNMIXX_COIN} cho ${target}\n` +
        `💰 Số dư mới: **${newBalance}** ${COIN_CONFIG.EMOJI_VNMIXX_COIN}`
    },
    INVALID_AMOUNT: {
      TITLE: 'SỐ LƯỢNG KHÔNG HỢP LỆ',
      DESCRIPTION: 'Số coin phải là số dương.'
    },
    VALIDATION: {
      TITLE: 'CÚ PHÁP SAI',
      DESCRIPTION:
        `**Cách dùng:** \`.coinadd @user <số_coin>\`\n\n` +
        `**Ví dụ:** \`.coinadd @user 500\``
    }
  },

  ADMIN_REMOVE: {
    SUCCESS: {
      TITLE: 'TRỪ COIN THÀNH CÔNG',
      DESCRIPTION: (target, amount, newBalance) =>
        `✅ Đã trừ **${amount}** ${COIN_CONFIG.EMOJI_VNMIXX_COIN} của ${target}\n` +
        `💰 Số dư mới: **${newBalance}** ${COIN_CONFIG.EMOJI_VNMIXX_COIN}`
    },
    INSUFFICIENT_BALANCE: {
      TITLE: 'KHÔNG ĐỦ COIN ĐỂ TRỪ',
      DESCRIPTION: (target, balance, amount) =>
        `${target} chỉ có **${balance}** ${COIN_CONFIG.EMOJI_VNMIXX_COIN}, không thể trừ **${amount}** ${COIN_CONFIG.EMOJI_VNMIXX_COIN}`
    },
    INVALID_AMOUNT: {
      TITLE: 'SỐ LƯỢNG KHÔNG HỢP LỆ',
      DESCRIPTION: 'Số coin phải là số dương.'
    },
    VALIDATION: {
      TITLE: 'CÚ PHÁP SAI',
      DESCRIPTION:
        `**Cách dùng:** \`.coinremove @user <số_coin>\`\n\n` +
        `**Ví dụ:** \`.coinremove @user 100\``
    }
  },

  ADMIN_SETUP: {
    SUCCESS: {
      TITLE: 'CẤU HÌNH COIN THÀNH CÔNG',
      DESCRIPTION: 'Đã cập nhật cấu hình coin cho server.'
    },
    EXCLUDED_CHANNELS: {
      TITLE: 'KÊNH LOẠI TRỪ COIN',
      DESCRIPTION: (channels) =>
        channels.length > 0
          ? `Các kênh sau **không** được cộng coin khi chat:\n${channels.map(id => `<#${id}>`).join(', ')}`
          : 'Không có kênh nào bị loại trừ.'
    },
    EXCLUDED_ROLES: {
      TITLE: 'ROLE LOẠI TRỪ COIN',
      DESCRIPTION: (roles) =>
        roles.length > 0
          ? `Các role sau **không** được cộng coin khi chat:\n${roles.map(id => `<@&${id}>`).join(', ')}`
          : 'Không có role nào bị loại trừ.'
    },
    VALIDATION: {
      TITLE: 'CÚ PHÁP SAI',
      DESCRIPTION:
        `**Cách dùng:**\n` +
        `• \`.coinsetup exclude channel <#kênh1> <#kênh2>...\` - Loại trừ kênh\n` +
        `• \`.coinsetup exclude role <@role1> <@role2>...\` - Loại trừ role\n` +
        `• \`.coinsetup remove channel <#kênh1> <#kênh2>...\` - Bỏ loại trừ kênh\n` +
        `• \`.coinsetup remove role <@role1> <@role2>...\` - Bỏ loại trừ role\n` +
        `• \`.coinsetup list\` - Xem danh sách loại trừ hiện tại`
    }
  },

  ERRORS: {
    PERMISSION_DENIED: {
      TITLE: 'KHÔNG ĐỦ QUYỀN',
      DESCRIPTION: 'Chỉ Administrator mới dùng được lệnh này.'
    },
    DATABASE_ERROR: {
      TITLE: 'LỖI CƠ SỞ DỮ LIỆU',
      DESCRIPTION: 'Có lỗi khi xử lý dữ liệu. Vui lòng thử lại.'
    },
    UNKNOWN_ERROR: {
      TITLE: 'LỖI KHÔNG XÁC ĐỊNH',
      DESCRIPTION: 'Có lỗi không xác định xảy ra. Vui lòng liên hệ Admin.'
    }
  }
};
