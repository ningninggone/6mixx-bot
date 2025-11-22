import { COIN_CONFIG } from '../utils/config.js';

/**
 * Info messages for Coin System
 * Contains all informational embed messages
 */
export const INFO_MESSAGES = {
  // ============================================
  // LEADERBOARD INFO
  // ============================================
  LEADERBOARD_TITLE: 'Top người dùng có nhiều coin nhất',
  LEADERBOARD_NO_USERS: 'Chưa có ai có coin cả 💸',
  LEADERBOARD_PAGE: (page, totalPages) => `Trang **${page}**/${totalPages}`,
  LEADERBOARD_EMPTY_PAGE: 'Không có dữ liệu cho trang này.',

  // ============================================
  // BALO INFO
  // ============================================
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
      VALUE: '• Xem cửa hàng: `.shop`\n• Mua album: `.buy <ID_ALBUM>`\n• Ví dụ: `.buy NMXX_ADM_22`'
    }
  },

  // ============================================
  // SHOP INFO
  // ============================================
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

  // ============================================
  // COINBALANCE INFO
  // ============================================
  COINBALANCE: {
    title: 'Thông tin tài khoản',
    PERMISSION_DENIED: {
      title: '❌ Không đủ quyền',
      description: 'Chỉ Quản trị viên mới có thể xem coin của người khác.'
    },
    USERNAME_FIELD: 'Họ và tên:',
    BALANCE_FIELD: 'Số dư hiện tại:',
    RANK_FIELD: 'Xếp hạng'
  },

  // ============================================
  // COINLOG INFO
  // ============================================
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

  // ============================================
  // BUY INFO
  // ============================================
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
        VALUE: commands =>
          commands
            .map(cmd => {
              if (cmd === 'coinadd')
                return '`.coinadd` (`themcoin`) `[@user] <số_coin>` — Thêm coin cho user';
              if (cmd === 'coinremove')
                return '`.coinremove` (`trucoin`) `[@user] <số_coin>` — Trừ coin của user';
              return `\`.${cmd}\``;
            })
            .join('\n')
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
  // VIP INFO
  // ============================================
  VIP: {
    title: 'Hệ thống VIP của VNMIXX',
    description: 'Bạn hãy nâng cấp lên các VIP cao hơn để nhận những quyền lợi riêng của VIP đó.',

    ERRORS: {
      SYSTEM_ERROR: {
        title: '❌ Lỗi hệ thống',
        description: 'Có lỗi xảy ra khi tải thông tin VIP!'
      },

      INVALID_LEVEL: {
        title: '❌ Lỗi',
        description: 'Cấp VIP không hợp lệ!'
      },

      NOT_ENOUGH_COINS: {
        title: '❌ Không đủ coin',
        description: (required, current) =>
          `Bạn cần **${required.toLocaleString()}** ${COIN_CONFIG.EMOJI_MIXX_COIN} để nâng cấp nhưng chỉ có **${current.toLocaleString()}** ${COIN_CONFIG.EMOJI_MIXX_COIN}!`
      },

      ALREADY_MAX_LEVEL: {
        title: '❌ Đã đạt cấp tối đa',
        description: 'Bạn đã đạt cấp VIP tối đa!'
      },

      DATABASE_ERROR: {
        title: '❌ Lỗi cơ sở dữ liệu',
        description: 'Có lỗi xảy ra khi cập nhật thông tin VIP!'
      },

      UPGRADE_FAILED: {
        title: '❌ Nâng cấp thất bại',
        description: 'Không thể nâng cấp VIP. Vui lòng thử lại!'
      }
    },

    SUCCESS: {
      UPGRADE: {
        title: '🎉 Nâng cấp VIP thành công!',
        description: (oldLevel, newLevel) =>
          `Chúc mừng! Bạn đã nâng cấp từ **VIP ${oldLevel}** lên **VIP ${newLevel}**!`
      }
    },

    CONFIRMATION: {
      title: 'Xác nhận nâng cấp VIP',
      description: (currentLevel, targetLevel, cost) =>
        `Bạn có muốn nâng cấp từ **VIP ${currentLevel}** lên **VIP ${targetLevel}** với giá **${cost.toLocaleString()}** ${COIN_CONFIG.EMOJI_MIXX_COIN} không?`,
      fields: (currentCoins, cost, remainingCoins) => [
        {
          name: '💰 Chi phí nâng cấp',
          value: `**${cost.toLocaleString()}** ${COIN_CONFIG.EMOJI_MIXX_COIN}`,
          inline: true
        },
        {
          name: '💵 Số dư hiện tại',
          value: `**${currentCoins.toLocaleString()}** ${COIN_CONFIG.EMOJI_MIXX_COIN}`,
          inline: true
        },
        {
          name: '📊 Số dư còn lại',
          value: `**${remainingCoins.toLocaleString()}** ${COIN_CONFIG.EMOJI_MIXX_COIN}`,
          inline: true
        }
      ],
      footer: 'Nhấn "Xác nhận" để nâng cấp hoặc "Hủy" để hủy'
    }
  }
};
