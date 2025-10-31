// Admin Commands Messages Constants
// All embed titles and descriptions for consistent messaging across admin commands

export const ADMIN_MESSAGES = {
  // Common permission errors
  PERMISSIONS: {
    ADMINISTRATOR: {
      TITLE: 'THIẾU QUYỀN',
      DESCRIPTION: 'Bạn cần có quyền **Quản trị viên** để thực hiện lệnh này.',
    },
    MANAGE_MESSAGES: {
      TITLE: 'THIẾU QUYỀN',
      DESCRIPTION: 'Bạn cần quyền **Quản lý tin nhắn** để sử dụng lệnh này.',
    },
    KICK_MEMBERS: {
      TITLE: 'THIẾU QUYỀN',
      DESCRIPTION:
        'Bạn cần có quyền **Quản lý thành viên** để thực hiện lệnh này.',
    },
    BAN_MEMBERS: {
      TITLE: 'THIẾU QUYỀN',
      DESCRIPTION: 'Bạn cần có quyền **Cấm thành viên** để thực hiện lệnh này.',
    },
    BOT_KICK_PERMISSION: {
      TITLE: 'THIẾU QUYỀN',
      DESCRIPTION:
        'Bot cần có quyền **Kick thành viên** để thực hiện lệnh này.',
    },
    BOT_BAN_PERMISSION: {
      TITLE: 'THIẾU QUYỀN',
      DESCRIPTION: 'Bot cần có quyền **Cấm thành viên** để thực hiện lệnh này.',
    },
  },

  // Common validation errors
  VALIDATION: {
    INVALID_SYNTAX: {
      TITLE: 'SAI CÚ PHÁP',
      DESCRIPTION: (command, example) =>
        `**Cách dùng:** \`${command}\`\n\n**Ví dụ:** \`${example}\``,
    },
    INVALID_AMOUNT: {
      TITLE: 'SỐ LƯỢNG KHÔNG HỢP LỆ',
      DESCRIPTION: 'Số lượng tin nhắn cần xóa phải nằm trong khoảng 1-300.',
    },
    INVALID_TARGET: {
      TITLE: 'KHÔNG HỢP LỆ',
      DESCRIPTION: (reason) => reason,
    },
    ALREADY_BANNED: {
      TITLE: 'KHÔNG HỢP LỆ',
      DESCRIPTION: 'Thành viên này đã bị cấm vĩnh viễn trước đó.',
    },
    NOT_FOUND: {
      TITLE: 'KHÔNG TÌM THẤY',
      DESCRIPTION: 'Thành viên không tồn tại trong máy chủ.',
    },
    ROLE_HIERARCHY: {
      TITLE: 'THIẾU QUYỀN',
      DESCRIPTION: (target) =>
        `Không thể ${target} thành viên có vai trò cao hơn hoặc bằng bạn.`,
    },
    BOT_ROLE_HIERARCHY: {
      TITLE: 'THIẾU QUYỀN',
      DESCRIPTION: (target) =>
        `Bot không thể ${target} thành viên có vai trò cao hơn hoặc bằng bot.`,
    },
    BOT_CANNOT_TARGET: {
      TITLE: 'THIẾU QUYỀN',
      DESCRIPTION: (target) => `Bot không thể ${target} thành viên này.`,
    },
  },

  // Ping command
  PING: {
    CHECKING: {
      TITLE: 'ĐANG KIỂM TRA...',
      DESCRIPTION: 'Vui lòng đợi trong giây lát.',
    },
    RESULT: {
      TITLE: 'KẾT QUẢ KIỂM TRA',
      DESCRIPTION: 'Kết quả kiểm tra độ trễ của bot.',
      MESSAGE_LATENCY: 'Độ trễ tin nhắn',
      API_LATENCY: 'Độ trễ API',
    },
  },

  // Clear command
  CLEAR: {
    SUCCESS: {
      TITLE: 'XÓA TIN NHẮN THÀNH CÔNG',
      DESCRIPTION: (count) => `Đã xóa **${count}** tin nhắn.`,
      USER_FIELD: 'Người dùng',
    },
  },

  // Kick command
  KICK: {
    CONFIRMATION: {
      TITLE: 'XÁC NHẬN KICK',
      DESCRIPTION: (displayName) =>
        `**${displayName}** sẽ bị kick khỏi máy chủ và có thể tham gia lại bằng link mời.`,
      MEMBER_FIELD: 'Thành viên',
      JOINED_FIELD: 'Tham gia',
      TOP_ROLE_FIELD: 'Vai trò cao nhất',
      ROLE_COUNT_FIELD: 'Số vai trò',
      ID_FIELD: 'ID',
      REASON_FIELD: 'Lý do',
    },
    CANCELLED: {
      TITLE: 'ĐÃ HỦY',
      DESCRIPTION: (displayName) => `Đã hủy lệnh kick **${displayName}**.`,
    },
    SUCCESS: {
      TITLE: 'ĐÃ KICK',
      DESCRIPTION: (displayName) =>
        `**${displayName}** đã bị kick khỏi máy chủ thành công.`,
      MEMBER_FIELD: 'Thành viên',
      ID_FIELD: 'ID',
      JOINED_FIELD: 'Đã tham gia',
      REASON_FIELD: 'Lý do',
    },
    EXECUTION_ERROR: {
      TITLE: 'LỖI',
      DESCRIPTION: (displayName) =>
        `Không thể kick **${displayName}**. Vui lòng thử lại sau.`,
    },
    TIMEOUT: {
      TITLE: 'HẾT THỜI GIAN',
      DESCRIPTION: 'Bạn đã không phản hồi trong 30 giây. Lệnh đã bị hủy.',
    },
    DM_MESSAGE: {
      TITLE: (guildName) => `BẠN ĐÃ BỊ KICK KHỎI ${guildName.toUpperCase()}`,
      DESCRIPTION: (guildName) =>
        `Bạn đã bị kick khỏi **${guildName}** bởi moderator.`,
      GUILD_FIELD: 'Máy chủ',
      MODERATOR_FIELD: 'Moderator',
      REASON_FIELD: 'Lý do',
      REJOIN_FIELD: 'Tham gia lại',
      REJOIN_VALUE: 'Bạn có thể tham gia lại máy chủ nếu có link mời.',
    },
  },

  // Ban command
  BAN: {
    CONFIRMATION: {
      TITLE: 'XÁC NHẬN BAN',
      DESCRIPTION: (displayName) =>
        `**${displayName}** sẽ bị cấm vĩnh viễn khỏi máy chủ.`,
      MEMBER_FIELD: 'Thành viên',
      JOINED_FIELD: 'Tham gia',
      TOP_ROLE_FIELD: 'Vai trò cao nhất',
      ROLE_COUNT_FIELD: 'Số vai trò',
      ID_FIELD: 'ID',
      REASON_FIELD: 'Lý do',
    },
    CANCELLED: {
      TITLE: 'ĐÃ HỦY',
      DESCRIPTION: (displayName) => `Đã hủy lệnh ban **${displayName}**.`,
    },
    SUCCESS: {
      TITLE: 'ĐÃ BAN',
      DESCRIPTION: (displayName) =>
        `**${displayName}** đã bị cấm vĩnh viễn khỏi máy chủ.`,
      MEMBER_FIELD: 'Thành viên',
      ID_FIELD: 'ID',
      JOINED_FIELD: 'Đã tham gia',
      REASON_FIELD: 'Lý do',
    },
    EXECUTION_ERROR: {
      TITLE: 'LỖI',
      DESCRIPTION: (displayName) =>
        `Không thể ban **${displayName}**. Vui lòng thử lại sau.`,
    },
    TIMEOUT: {
      TITLE: 'HẾT THỜI GIAN',
      DESCRIPTION: 'Bạn đã không phản hồi trong 30 giây. Lệnh đã bị hủy.',
    },
    DM_MESSAGE: {
      TITLE: (guildName) => `BẠN ĐÃ BỊ BAN KHỎI ${guildName.toUpperCase()}`,
      DESCRIPTION: (guildName) =>
        `Bạn đã bị cấm vĩnh viễn khỏi **${guildName}** bởi moderator.`,
      GUILD_FIELD: 'Máy chủ',
      MODERATOR_FIELD: 'Moderator',
      REASON_FIELD: 'Lý do',
      APPEAL_FIELD: 'Kháng cáo',
      APPEAL_VALUE: 'Không thể kháng cáo lệnh cấm vĩnh viễn.',
    },
  },

  // Timeout command
  TIMEOUT: {
    CONFIRMATION: {
      TITLE: 'XÁC NHẬN TIMEOUT',
      DESCRIPTION: (displayName, duration) =>
        `**${displayName}** sẽ bị timeout trong **${duration}**.`,
      MEMBER_FIELD: 'Thành viên',
      DURATION_FIELD: 'Thời gian',
      REASON_FIELD: 'Lý do',
    },
    CANCELLED: {
      TITLE: 'ĐÃ HỦY',
      DESCRIPTION: (displayName) => `Đã hủy lệnh timeout **${displayName}**.`,
    },
    SUCCESS: {
      TITLE: 'ĐÃ TIMEOUT',
      DESCRIPTION: (displayName, duration) =>
        `**${displayName}** đã bị timeout trong **${duration}**.`,
      MEMBER_FIELD: 'Thành viên',
      DURATION_FIELD: 'Thời gian',
      REASON_FIELD: 'Lý do',
      EXPIRES_FIELD: 'Hết hạn',
    },
    EXECUTION_ERROR: {
      TITLE: 'LỖI',
      DESCRIPTION: (displayName) =>
        `Không thể timeout **${displayName}**. Vui lòng thử lại sau.`,
    },
    TIMEOUT: {
      TITLE: 'HẾT THỜI GIAN',
      DESCRIPTION: 'Bạn đã không phản hồi trong 30 giây. Lệnh đã bị hủy.',
    },
    DM_MESSAGE: {
      TITLE: (guildName) => `BẠN ĐÃ BỊ TIMEOUT TẠI ${guildName.toUpperCase()}`,
      DESCRIPTION: (guildName, duration) =>
        `Bạn đã bị timeout tại **${guildName}** trong **${duration}** bởi moderator.`,
      GUILD_FIELD: 'Máy chủ',
      MODERATOR_FIELD: 'Moderator',
      DURATION_FIELD: 'Thời gian',
      REASON_FIELD: 'Lý do',
      EXPIRES_FIELD: 'Hết hạn',
    },
  },

  // Lock/Unlock commands
  LOCK: {
    CONFIRMATION: {
      TITLE: 'XÁC NHẬN KHÓA',
      DESCRIPTION: (channelName) =>
        `Kênh **${channelName}** sẽ bị khóa và chỉ admin mới có thể gửi tin nhắn.`,
      CHANNEL_FIELD: 'Kênh',
      REASON_FIELD: 'Lý do',
    },
    CANCELLED: {
      TITLE: 'ĐÃ HỦY',
      DESCRIPTION: (channelName) => `Đã hủy lệnh khóa kênh **${channelName}**.`,
    },
    SUCCESS: {
      TITLE: 'ĐÃ KHÓA KÊNH',
      DESCRIPTION: (channelName) =>
        `Kênh **${channelName}** đã bị khóa thành công.`,
      CHANNEL_FIELD: 'Kênh',
      REASON_FIELD: 'Lý do',
    },
    EXECUTION_ERROR: {
      TITLE: 'LỖI',
      DESCRIPTION: (channelName) =>
        `Không thể khóa kênh **${channelName}**. Vui lòng thử lại sau.`,
    },
    TIMEOUT: {
      TITLE: 'HẾT THỜI GIAN',
      DESCRIPTION: 'Bạn đã không phản hồi trong 30 giây. Lệnh đã bị hủy.',
    },
  },

  UNLOCK: {
    CONFIRMATION: {
      TITLE: 'XÁC NHẬN MỞ KHÓA',
      DESCRIPTION: (channelName) =>
        `Kênh **${channelName}** sẽ được mở khóa và mọi người có thể gửi tin nhắn.`,
      CHANNEL_FIELD: 'Kênh',
      REASON_FIELD: 'Lý do',
    },
    CANCELLED: {
      TITLE: 'ĐÃ HỦY',
      DESCRIPTION: (channelName) =>
        `Đã hủy lệnh mở khóa kênh **${channelName}**.`,
    },
    SUCCESS: {
      TITLE: 'ĐÃ MỞ KHÓA KÊNH',
      DESCRIPTION: (channelName) =>
        `Kênh **${channelName}** đã được mở khóa thành công.`,
      CHANNEL_FIELD: 'Kênh',
      REASON_FIELD: 'Lý do',
    },
    EXECUTION_ERROR: {
      TITLE: 'LỖI',
      DESCRIPTION: (channelName) =>
        `Không thể mở khóa kênh **${channelName}**. Vui lòng thử lại sau.`,
    },
    TIMEOUT: {
      TITLE: 'HẾT THỜI GIAN',
      DESCRIPTION: 'Bạn đã không phản hồi trong 30 giây. Lệnh đã bị hủy.',
    },
  },

  // Ban list command
  BANLIST: {
    EMPTY: {
      TITLE: 'DANH SÁCH BAN TRỐNG',
      DESCRIPTION: 'Máy chủ này chưa có ai bị ban.',
    },
    LIST: {
      TITLE: 'DANH SÁCH BAN',
      DESCRIPTION: (count) =>
        `Có **${count}** thành viên bị ban trong máy chủ.`,
      USER_FIELD: 'Người dùng',
      REASON_FIELD: 'Lý do',
      DATE_FIELD: 'Ngày ban',
    },
  },

  // Unban command
  UNBAN: {
    SUCCESS: {
      TITLE: 'ĐÃ UNBAN',
      DESCRIPTION: (userTag) => `**${userTag}** đã được bỏ ban thành công.`,
      USER_FIELD: 'Người dùng',
      ID_FIELD: 'ID',
      REASON_FIELD: 'Lý do',
    },
    NOT_BANNED: {
      TITLE: 'KHÔNG HỢP LỆ',
      DESCRIPTION: (userTag) => `**${userTag}** không có trong danh sách ban.`,
    },
    EXECUTION_ERROR: {
      TITLE: 'LỖI',
      DESCRIPTION: (userTag) =>
        `Không thể unban **${userTag}**. Vui lòng thử lại sau.`,
    },
  },

  // System errors
  SYSTEM: {
    ERROR: {
      TITLE: 'LỖI HỆ THỐNG',
      DESCRIPTION:
        'Đã xảy ra lỗi không mong muốn khi xử lý lệnh.\n\nVui lòng thử lại hoặc liên hệ Admin để được hỗ trợ.',
    },
  },

  // Button labels
  BUTTONS: {
    CONFIRM: 'Xác nhận',
    CANCEL: 'Hủy',
  },
};
