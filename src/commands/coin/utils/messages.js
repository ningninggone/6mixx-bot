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
      title: 'Không có quyền',
      description: permissionName =>
        `Bạn không có quyền ${permissionName} để sử dụng lệnh này. Vui lòng thử lại hoặc liên hệ Quản Trị Viên.`
    }
  },

  // ============================================
  // ERROR MESSAGES
  // ============================================
  ERRORS: {
    PERMISSION_DENIED: {
      title: 'Không đủ quyền',
      description: 'Chỉ Quản trị viên mới có thể sử dụng lệnh này.'
    },
    DATABASE_ERROR: {
      title: 'Lỗi cơ sở dữ liệu',
      description: 'Có lỗi khi xử lý dữ liệu. Vui lòng thử lại sau.'
    },
    UNKNOWN_ERROR: {
      title: 'Lỗi không xác định',
      description: 'Có lỗi không xác định xảy ra. Vui lòng liên hệ Quản trị viên.'
    }
  },

  // ============================================
  // WARNING MESSAGES
  // ============================================
  WARNINGS: {
    INSUFFICIENT_BALANCE: {
      title: 'Không đủ coin',
      description: (balance, required) =>
        `Bạn chỉ có **${balance}** ${COIN_CONFIG.EMOJI_MIXX_COIN} nhưng cần ít nhất **${required}** ${COIN_CONFIG.EMOJI_MIXX_COIN}`
    },
    MINIMUM_AMOUNT: {
      title: 'Số lượng quá ít',
      description: minAmount =>
        `Số coin chuyển tối thiểu là **${minAmount}** ${COIN_CONFIG.EMOJI_MIXX_COIN}`
    },
    INVALID_AMOUNT: {
      title: 'Số lượng không hợp lệ',
      description: 'Số coin phải là số dương.'
    },
    SAME_USER: {
      title: 'Không thể tự chuyển cho mình',
      description: 'Bạn không thể chuyển coin cho chính mình.'
    },
    USER_NOT_FOUND: {
      title: 'Người nhận không tồn tại',
      description: 'Người dùng này chưa có tài khoản coin.'
    },
    INSUFFICIENT_BALANCE_REMOVE: {
      title: 'Không đủ coin để trừ',
      description: (target, balance, amount) =>
        `${target} chỉ có **${balance}** ${COIN_CONFIG.EMOJI_MIXX_COIN}, không thể trừ **${amount}** ${COIN_CONFIG.EMOJI_MIXX_COIN}`
    }
  },

  // ============================================
  // SUCCESS MESSAGES
  // ============================================
  SUCCESS: {
    BALANCE: {
      title: 'Số dư coin',
      description: (user, balance, rank) => {
        let msg = `${user} có **${balance}** ${COIN_CONFIG.EMOJI_MIXX_COIN}`;
        if (rank) {
          msg += `\n🏆 Xếp hạng: **#${rank}**`;
        }
        return msg;
      }
    },
    TRANSFER: {
      title: 'Chuyển coin thành công',
      description: (sender, receiver, amount) =>
        `✅ ${sender} đã chuyển **${amount}** ${COIN_CONFIG.EMOJI_MIXX_COIN} cho ${receiver}`
    },
    ADMIN_ADD: {
      title: 'Thêm coin thành công',
      description: (target, amount, newBalance) =>
        `✅ Đã thêm **${amount}** ${COIN_CONFIG.EMOJI_MIXX_COIN} cho ${target}\n` +
        `💰 Số dư mới: **${newBalance}** ${COIN_CONFIG.EMOJI_MIXX_COIN}`
    },
    ADMIN_REMOVE: {
      title: 'Trừ coin thành công',
      description: (target, amount, newBalance) =>
        `✅ Đã trừ **${amount}** ${COIN_CONFIG.EMOJI_MIXX_COIN} của ${target}\n` +
        `💰 Số dư mới: **${newBalance}** ${COIN_CONFIG.EMOJI_MIXX_COIN}`
    },
    ADMIN_SETUP: {
      title: 'Cấu hình coin thành công',
      description: 'Đã cập nhật cấu hình coin cho server.'
    }
  },

  // ============================================
  // INFO MESSAGES
  // ============================================
  INFO: {
    LEADERBOARD_TITLE: 'Top người dùng có nhiều coin nhất',
    LEADERBOARD_NO_USERS: 'Chưa có ai có coin cả 💸',
    LEADERBOARD_PAGE: (page, totalPages) => `Trang **${page}**/${totalPages}`,
    LEADERBOARD_EMPTY_PAGE: 'Không có dữ liệu cho trang này.',

    // 🎒 BALO - Chỉ chứa messages cho lệnh .balo
    BALO: {
      EMPTY_TITLE: '🎒 Balo trống',
      EMPTY_DESCRIPTION_NO_ACCOUNT:
        'Bạn chưa có tài khoản coin. Hãy chat để nhận coin và bắt đầu mua album!',
      EMPTY_DESCRIPTION_WITH_ACCOUNT: (balance, emoji) =>
        `Bạn chưa mua album nào!\n\n` +
        `**Số dư hiện tại:** ${balance.toLocaleString()} ${emoji}\n\n` +
        `💡 Dùng lệnh \`.shop\` để xem danh sách album có thể mua!`,
      title: username => `🎒 Balo của ${username}`,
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
      }
    },

    // 🛒 SHOP - Messages cho lệnh .shop
    SHOP: {
      title: 'Cửa hàng album',
      NOTES_FIELD: {
        NAME: 'Lưu ý',
        VALUE:
          '- Mỗi album chỉ mua được 1 lần\n' +
          '- Bạn có thể sở hữu tất cả các album\n' +
          '- Vai trò sẽ tự động cập nhật khi bạn mua thêm album'
      },
      ERROR: {
        title: 'Lỗi',
        description: 'Không thể tải cửa hàng. Vui lòng thử lại sau.'
      }
    },

    // 💰 COINBALANCE - Messages cho lệnh .coinbalance/.tk
    COINBALANCE: {
      PERMISSION_DENIED: {
        title: '❌ Không đủ quyền',
        description: 'Chỉ Quản trị viên mới có thể xem coin của người khác.'
      },
      title: 'Thông tin tài khoản',
      USERNAME_FIELD: 'Họ và tên:',
      BALANCE_FIELD: 'Số dư hiện tại:',
      RANK_FIELD: 'Xếp hạng'
    },

    // 📊 COINLOG - Messages cho lệnh .coinlog/.lsgd
    COINLOG: {
      INVALID_PAGE: {
        title: 'Trang không hợp lệ',
        description: 'Số trang phải lớn hơn 0.'
      },
      NO_TRANSACTIONS: {
        title: 'Không có giao dịch',
        description: (isSelf, targetUserId) =>
          isSelf
            ? 'Bạn chưa có giao dịch coin nào.'
            : `<@${targetUserId}> chưa có giao dịch coin nào.`
      },
      PAGE_NOT_FOUND: {
        title: 'Trang không tồn tại',
        description: totalPages => `Chỉ có ${totalPages} trang.`
      },
      title: username => `📊 Lịch sử giao dịch ${username}`,
      FILTER_TEXT: filter =>
        filter === 'all' ? 'Tất cả' : filter === 'incoming' ? 'Nhận vào' : 'Chuyển đi'
    },

    // 🛍️ BUY - Messages cho lệnh .buy
    BUY: {
      MISSING_INFO: {
        title: 'Thiếu thông tin',
        description:
          '**Cách dùng:** `.buy <ID_ALBUM>`\n\n' +
          '**Ví dụ:** `.buy NMXX_ADM_22`\n\n' +
          '💡 Dùng lệnh `.shop` để xem danh sách album và ID!'
      },
      ALBUM_NOT_FOUND: {
        title: 'Album không tồn tại',
        description: albumId =>
          `Không tìm thấy album với ID **${albumId}**\n\n` +
          '💡 Dùng lệnh `.shop` để xem danh sách album có sẵn!'
      },
      ALREADY_OWNED: {
        title: 'Đã sở hữu album',
        description: albumName => `Bạn đã sở hữu album **${albumName}** rồi!`
      },
      INSUFFICIENT_BALANCE: {
        title: 'Không đủ coin',
        description: (required, currentBalance, shortBy) =>
          `Bạn cần **${required}** ${COIN_CONFIG.EMOJI_MIXX_COIN} để mua album này\n` +
          `Số dư hiện tại: **${currentBalance}** ${COIN_CONFIG.EMOJI_MIXX_COIN}\n` +
          `Còn thiếu: **${shortBy}** ${COIN_CONFIG.EMOJI_MIXX_COIN}`
      },
      USER_NOT_FOUND: {
        title: 'Tài khoản không tồn tại',
        description: 'Bạn chưa có tài khoản coin. Hãy chat để nhận coin!'
      },
      SUCCESS: {
        title: '✅ Mua album thành công',
        description: (user, albumName) =>
          `Chúc mừng ${user}! Bạn đã mua thành công album **${albumName}**!`,
        ALBUM_FIELD: 'Album đã mua',
        BALANCE_FIELD: 'Số dư còn lại',
        TOTAL_ALBUMS_FIELD: 'Tổng số album',
        ROLE_FIELD: 'Vai trò nhận được'
      },
      ERROR: {
        title: 'Lỗi',
        description: 'Có lỗi không xác định xảy ra. Vui lòng thử lại sau.'
      }
    }
  },

  // ============================================
  // HELP MESSAGES
  // ============================================
  HELP: {
    MAIN_TITLE: 'Hướng Dẫn Hệ Thống Coin',

    SECTIONS: {
      HOW_TO_EARN: {
        CHAT: {
          NAME: 'Từ chat',
          VALUE: () =>
            `- Nhận ngẫu nhiên cho **${COIN_CONFIG.COIN_AMOUNT_MIN}-${COIN_CONFIG.COIN_AMOUNT_MAX}** ${COIN_CONFIG.EMOJI_MIXX_COIN} mỗi tin nhắn/2 phút\n` +
            `- Kênh premium (<#${COIN_CONFIG.PREMIUM_CHANNEL_IDS[0]}>, <#${COIN_CONFIG.PREMIUM_CHANNEL_IDS[1]}>): nhận ngẫu nhiên **${COIN_CONFIG.PREMIUM_CHANNEL_MIN}-${COIN_CONFIG.PREMIUM_CHANNEL_MAX}** ${COIN_CONFIG.EMOJI_MIXX_COIN} cho mỗi tin nhắn/2 phút\n` +
            `- Kênh đặc biệt (<#${COIN_CONFIG.SPECIAL_CHANNEL_IDS[0]}>, <#${COIN_CONFIG.SPECIAL_CHANNEL_IDS[1]}>, <#${COIN_CONFIG.SPECIAL_CHANNEL_IDS[2]}>): nhận ${COIN_CONFIG.SPECIAL_CHANNEL_BONUS} ${COIN_CONFIG.EMOJI_MIXX_COIN} cho mỗi tin nhắn`
        },
        WORDCHAIN: {
          NAME: 'Từ trò chơi nối từ',
          VALUE: () =>
            `- **Nhận ${COIN_CONFIG.WORDCHAIN_WORD_REWARD}** ${COIN_CONFIG.EMOJI_MIXX_COIN} mỗi từ nối được\n` +
            `- **Nhận ${COIN_CONFIG.WORDCHAIN_WINNER_BONUS}** ${COIN_CONFIG.EMOJI_MIXX_COIN} cho người thắng\n` +
            `- **Trừ ${COIN_CONFIG.WORDCHAIN_SEARCH_PENALTY}** ${COIN_CONFIG.EMOJI_MIXX_COIN} mỗi lần search`
        },
        CONFESSION: {
          NAME: 'Từ Confession',
          VALUE: () =>
            `- **Nhận ${COIN_CONFIG.CONFESSION_APPROVE_REWARD}** ${COIN_CONFIG.EMOJI_MIXX_COIN} khi confession được duyệt`
        },
        GIFTCODE: {
          NAME: 'Từ Giftcode',
          VALUE: '- Nhận coin từ giftcode do Quản Trị Viên tạo\n- Mỗi giftcode chỉ dùng được 1 lần'
        },
        TRANSFER: {
          NAME: 'Nhận coin',
          VALUE: '- Nhận coin từ người khác chuyển cho'
        }
      },
      ADMIN_COMMANDS: {
        NAME: 'Lệnh Quản Trị',
        VALUE: (commands) =>
          commands.map(cmd => {
            if (cmd === 'coinadd') return '`.coinadd` (`themcoin`) `[@user] <số_coin>` — Thêm coin cho user';
            if (cmd === 'coinremove') return '`.coinremove` (`trucoin`) `[@user] <số_coin>` — Trừ coin của user';
            return `\`.${cmd}\``;
          }).join('\n')
      },
      USER_COMMANDS: {
        NAME: 'Lệnh Người Dùng',
        VALUE: () =>
          '1. `.coinbalance` (`tk`) — Xem coin và rank của bạn\n' +
          '2. `.coinleaderboard` (`bxh`, `rank`, `top`) — Bảng xếp hạng coin\n' +
          '3. `.coinlog` (`lsgd`, `ls`) — Lịch sử giao dịch\n' +
          '4. `.cointransfer` (`ck`, `chuyenkhoan`, `gui`) `@user 100` — Chuyển coin\n' +
          '5. `.coinbalance @user` — Xem coin của người khác\n' +
          '6. `.shop` (`cuahang`) — Xem menu cửa hàng\n' +
          '7. `.shop album` — Xem cửa hàng album\n' +
          '8. `.shop booster` — Xem gói nâng cấp coin\n' +
          '9. `.buy` (`mua`) `<ID>` — Mua album hoặc upgrade\n' +
          '10. `.balo` (`tui`) — Xem balo và album đã sưu tập\n' +
          '11. `.giftcode` (`gc`) `<mã>` — Nhận coin từ giftcode\n' +
          '12. `.giftcodelist` (`gclist`) — Danh sách giftcode (có bộ lọc)\n' +
          '13. `.giftcodeadd` (`gcadd`) `<mã> <số_lượt> <số_coin>` — Tạo giftcode\n' +
          '14. `.giftcodepause` (`gcpause`) `<mã>` — Dừng giftcode'
      }
    }
  },

  // ============================================
  // VALIDATION MESSAGES
  // ============================================
  VALIDATION: {
    TRANSFER_SYNTAX: {
      title: 'Cú pháp sai',
      description:
        '**Cách dùng:** `.cointransfer` (aliases: `ck`, `chuyenkhoan`, `gui`) `@user <số_coin>`\n\n' +
        '**Ví dụ:** `.cointransfer @user 100` hoặc `.gui @user 100`'
    },
    ADMIN_ADD_SYNTAX: {
      title: 'Cú pháp sai',
      description:
        '**Cách dùng:** `.coinadd` (aliases: `themcoin`) `[@user] <số_coin>`\n\n' +
        '**Ví dụ:**\n' +
        '• `.coinadd @user 500` - Thêm coin cho người khác\n' +
        '• `.coinadd 500` - Thêm coin cho chính mình'
    },
    ADMIN_REMOVE_SYNTAX: {
      title: 'Cú pháp sai',
      description:
        '**Cách dùng:** `.coinremove` (aliases: `trucoin`) `[@user] <số_coin>`\n\n' +
        '**Ví dụ:**\n' +
        '• `.coinremove @user 100` - Trừ coin của người khác\n' +
        '• `.coinremove 100` - Trừ coin của chính mình'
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
    ALL: 'Tất cả',
    INCOMING: 'Nhận vào',
    OUTGOING: 'Chuyển đi'
  },

  // ============================================
  // GIFTCODE MESSAGES
  // ============================================
  GIFTCODE: {
    // Command usage
    USAGE: {
      title: 'Sử dụng giftcode',
      description:
        '**Cách dùng:** `.giftcode <mã_giftcode>`\n\n' + '**Ví dụ:** `.giftcode WELCOME2024`'
    },

    // Success messages
    SUCCESS: {
      title: 'Nhận giftcode thành công!',
      description: (user, code, amount, balance) =>
        `${user} đã nhận **${amount.toLocaleString()}** ${COIN_CONFIG.EMOJI_MIXX_COIN} từ giftcode **${code}**!\n\n` +
        `💰 **Số dư hiện tại:** ${balance.toLocaleString()} ${COIN_CONFIG.EMOJI_MIXX_COIN}`,
      REMAINING_FIELD: 'Lượt còn lại',
      EXHAUSTED_FIELD: 'Trạng thái'
    },

    // Error messages
    ERRORS: {
      INVALID_CODE: {
        title: 'Mã giftcode không hợp lệ',
        description: 'Mã giftcode phải là chuỗi ký tự hợp lệ. Vui lòng kiểm tra lại.'
      },
      NOT_FOUND: {
        title: 'Giftcode không tồn tại',
        description: 'Mã giftcode này không tồn tại hoặc đã bị vô hiệu hóa.'
      },
      EXHAUSTED: {
        title: 'Giftcode đã hết lượt sử dụng',
        description: 'Giftcode này đã được sử dụng hết số lượt cho phép.'
      },
      ALREADY_USED: {
        title: 'Đã sử dụng giftcode này',
        description: 'Bạn đã sử dụng giftcode này trước đó. Mỗi giftcode chỉ được sử dụng một lần.'
      },
      DATABASE_ERROR: {
        title: 'Lỗi hệ thống',
        description: 'Có lỗi khi xử lý giftcode. Vui lòng thử lại sau.'
      }
    },

    // Admin command messages
    ADMIN: {
      CREATE: {
        SUCCESS: {
          title: 'Tạo giftcode thành công',
          description: (code, maxUses, coinAmount) =>
            `Giftcode **${code}** đã được tạo thành công!\n\n` +
            `🔢 **Số lượt sử dụng tối đa:** ${maxUses}\n` +
            `💰 **Số coin mỗi lượt:** ${coinAmount.toLocaleString()} ${COIN_CONFIG.EMOJI_MIXX_COIN}`,
          USAGE_INFO: 'Người dùng có thể nhập `.giftcode <mã>` để nhận coin.'
        },
        CODE_EXISTS: {
          title: 'Mã giftcode đã tồn tại',
          description: 'Mã giftcode này đã tồn tại. Vui lòng chọn mã khác.'
        }
      },

      USAGE: {
        title: 'Tạo giftcode',
        description:
          '**Cách dùng:** `.giftcodeadd <mã> <số_lượt> <số_coin>`\n\n' +
          '**Ví dụ:** `.giftcodeadd WELCOME 50 1000`\n\n' +
          '**Giải thích:**\n' +
          `• **<mã>:** Mã giftcode (tối đa 20 ký tự)\n` +
          `• **<số_lượt>:** Số người có thể sử dụng (1-10000)\n` +
          `• **<số_coin>:** Số coin mỗi người nhận (1-1000000)`
      },

      VALIDATION: {
        INVALID_MAX_USES: {
          title: 'Số lượt không hợp lệ',
          description: 'Số lượt sử dụng phải từ 1 đến 10,000.'
        },
        INVALID_COIN_AMOUNT: {
          title: 'Số coin không hợp lệ',
          description: 'Số coin phải từ 1 đến 1,000,000.'
        },
        INVALID_CODE_LENGTH: {
          title: 'Mã giftcode quá dài',
          description: 'Mã giftcode không được vượt quá 20 ký tự.'
        }
      },

      // Pause command messages
      PAUSE: {
        SUCCESS: {
          title: 'Dừng giftcode thành công',
          description: code =>
            `Giftcode **${code}** đã được dừng thành công!\n\n` +
            `🔒 Người dùng sẽ không thể nhận coin từ giftcode này nữa.`
        },

        USAGE: {
          title: 'Dừng giftcode',
          description:
            '**Cách dùng:** `.giftcodepause <mã_giftcode>`\n\n' +
            '**Ví dụ:** `.giftcodepause WELCOME2024`\n\n' +
            '**Lưu ý:** Chỉ người tạo hoặc Admin mới có thể dừng giftcode.'
        },

        ERRORS: {
          NOT_AUTHORIZED: {
            title: 'Không có quyền',
            description: 'Chỉ người tạo giftcode hoặc Quản trị viên mới có thể dừng giftcode này.'
          }
        }
      },

      // List command messages
      LIST: {
        USAGE: {
          title: 'Danh sách giftcode',
          description:
            '**Cách dùng:** `.giftcodelist [bộ_lọc_trạng_thái] [bộ_lọc_lượt_dùng] [trang]`\n\n' +
            '**Ví dụ:**\n' +
            `• \`.giftcodelist\` - Xem tất cả\n` +
            `• \`.giftcodelist active\` - Chỉ giftcode đang chạy\n` +
            `• \`.giftcodelist active available 2\` - Trang 2, giftcode đang chạy và chưa hết lượt\n\n` +
            '**Bộ lọc trạng thái:**\n' +
            `• \`all\` - Tất cả (mặc định)\n` +
            `• \`active\` - Đang chạy\n` +
            `• \`inactive\` - Đã dừng\n\n` +
            '**Bộ lọc lượt dùng:**\n' +
            `• \`all\` - Tất cả (mặc định)\n` +
            `• \`available\` - Chưa hết lượt\n` +
            `• \`exhausted\` - Đã hết lượt`
        },

        NO_GIFTCODES: {
          title: 'Không có giftcode',
          DESCRIPTION_ADMIN: 'Không có giftcode nào trong hệ thống.',
          DESCRIPTION_USER: 'Bạn chưa tạo giftcode nào.'
        },

        INVALID_PAGE: {
          title: 'Trang không hợp lệ',
          description: 'Số trang phải lớn hơn 0.'
        },

        PAGE_NOT_FOUND: {
          title: 'Trang không tồn tại',
          description: totalPages =>
            `Chỉ có ${totalPages} trang. Vui lòng chọn trang từ 1 đến ${totalPages}.`
        }
      }
    }
  }
};
