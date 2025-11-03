// Admin Commands Messages Constants
// All embed titles and descriptions for consistent messaging across admin commands
// Format: Titles ALL CAPS, Vietnamese only, following standardized patterns

export const ADMIN_MESSAGES = {
  // Common permission errors - Format: KHÔNG THỂ + [verb]
  PERMISSIONS: {
    ADMINISTRATOR: {
      TITLE: 'KHÔNG THỂ THỰC HIỆN LỆNH',
      DESCRIPTION:
        'Bạn không có quyền thực hiện lệnh này. Vui lòng liên hệ Quản trị viên để được hỗ trợ.',
    },
    MANAGE_MESSAGES: {
      TITLE: 'KHÔNG THỂ THỰC HIỆN LỆNH',
      DESCRIPTION:
        'Bạn không có quyền quản lý tin nhắn. Vui lòng liên hệ Quản trị viên để được hỗ trợ.',
    },
    KICK_MEMBERS: {
      TITLE: 'KHÔNG THỂ THỰC HIỆN LỆNH',
      DESCRIPTION:
        'Bạn không có quyền quản lý thành viên. Vui lòng liên hệ Quản trị viên để được hỗ trợ.',
    },
    BAN_MEMBERS: {
      TITLE: 'KHÔNG THỂ THỰC HIỆN LỆNH',
      DESCRIPTION:
        'Bạn không có quyền cấm thành viên. Vui lòng liên hệ Quản trị viên để được hỗ trợ.',
    },
    BOT_KICK_PERMISSION: {
      TITLE: 'KHÔNG THỂ THỰC HIỆN HÀNH ĐỘNG',
      DESCRIPTION:
        'Bot không có quyền kick thành viên. Vui lòng cấp quyền cho bot và thử lại.',
    },
    BOT_BAN_PERMISSION: {
      TITLE: 'KHÔNG THỂ THỰC HIỆN HÀNH ĐỘNG',
      DESCRIPTION:
        'Bot không có quyền cấm thành viên. Vui lòng cấp quyền cho bot và thử lại.',
    },
  },

  // Common validation errors - Format: KHÔNG THỂ + [verb]
  VALIDATION: {
    INVALID_SYNTAX: {
      TITLE: 'KHÔNG THỂ XỬ LÝ LỆNH',
      DESCRIPTION: (command, example) =>
        `Cú pháp lệnh không đúng. Vui lòng sử dụng:\n**Cách dùng:** \`${command}\`\n**Ví dụ:** \`${example}\``,
    },
    INVALID_AMOUNT: {
      TITLE: 'KHÔNG THỂ XỬ LÝ SỐ LƯỢNG',
      DESCRIPTION:
        'Số lượng tin nhắn cần xóa phải nằm trong khoảng 1-300. Vui lòng nhập số hợp lệ.',
    },
    INVALID_TARGET: {
      TITLE: 'KHÔNG THỂ XỬ LÝ ĐỐI TƯỢNG',
      DESCRIPTION: (reason) => reason,
    },
    ALREADY_BANNED: {
      TITLE: 'KHÔNG THỂ XỬ LÝ ĐỐI TƯỢNG',
      DESCRIPTION:
        'Thành viên này đã bị cấm vĩnh viễn trước đó. Vui lòng kiểm tra danh sách ban.',
    },
    NOT_FOUND: {
      TITLE: 'KHÔNG THỂ TÌM THẤY THÀNH VIÊN',
      DESCRIPTION:
        'Thành viên không tồn tại trong máy chủ. Vui lòng kiểm tra lại và thử lại.',
    },
    ROLE_HIERARCHY: {
      TITLE: 'KHÔNG THỂ THỰC HIỆN HÀNH ĐỘNG',
      DESCRIPTION: (target) =>
        `Bạn không thể ${target} thành viên có vai trò cao hơn hoặc bằng bạn. Vui lòng kiểm tra lại vai trò.`,
    },
    BOT_ROLE_HIERARCHY: {
      TITLE: 'KHÔNG THỂ THỰC HIỆN HÀNH ĐỘNG',
      DESCRIPTION: (target) =>
        `Bot không thể ${target} thành viên có vai trò cao hơn hoặc bằng bot. Vui lòng điều chỉnh vai trò của bot.`,
    },
    BOT_CANNOT_TARGET: {
      TITLE: 'KHÔNG THỂ THỰC HIỆN HÀNH ĐỘNG',
      DESCRIPTION: (target) =>
        `Bot không thể ${target} thành viên này. Vui lòng kiểm tra lại quyền của bot.`,
    },
  },

  // Ping command - Format: INFO/WARNING
  PING: {
    CHECKING: {
      TITLE: 'HỆ THỐNG ĐANG XỬ LÝ',
      DESCRIPTION: 'Đang kiểm tra độ trễ của bot. Vui lòng đợi trong giây lát.',
    },
    RESULT: {
      TITLE: 'THÔNG TIN ĐANG ĐƯỢC HIỂN THỊ',
      DESCRIPTION: 'Kết quả kiểm tra độ trễ của bot.',
      MESSAGE_LATENCY: 'Độ trễ tin nhắn',
      API_LATENCY: 'Độ trễ API',
    },
  },

  // Clear command - Format: SUCCESS
  CLEAR: {
    SUCCESS: {
      TITLE: 'ĐÃ XÓA TIN NHẮN',
      DESCRIPTION: (count) =>
        `Đã xóa thành công **${count}** tin nhắn. Hệ thống đã hoàn tất thao tác.`,
      USER_FIELD: 'Người dùng',
    },
  },

  // Kick command
  KICK: {
    CONFIRMATION: {
      TITLE: 'YÊU CẦU ĐANG CHỜ XÁC NHẬN',
      DESCRIPTION: (displayName) =>
        `Yêu cầu kick **${displayName}** đang chờ xác nhận. Thành viên sẽ bị kick khỏi máy chủ và có thể tham gia lại bằng link mời.`,
      MEMBER_FIELD: 'Thành viên',
      JOINED_FIELD: 'Tham gia',
      TOP_ROLE_FIELD: 'Vai trò cao nhất',
      ROLE_COUNT_FIELD: 'Số vai trò',
      ID_FIELD: 'ID',
      REASON_FIELD: 'Lý do',
    },
    CANCELLED: {
      TITLE: 'LỆNH ĐÃ ĐƯỢC HỦY',
      DESCRIPTION: (displayName) =>
        `Lệnh kick **${displayName}** đã được hủy. Không có thao tác nào được thực hiện.`,
    },
    SUCCESS: {
      TITLE: 'ĐÃ KICK',
      DESCRIPTION: (displayName) =>
        `**${displayName}** đã bị kick khỏi máy chủ thành công. Thành viên có thể tham gia lại bằng link mời.`,
      MEMBER_FIELD: 'Thành viên',
      ID_FIELD: 'ID',
      JOINED_FIELD: 'Đã tham gia',
      REASON_FIELD: 'Lý do',
    },
    EXECUTION_ERROR: {
      TITLE: 'KHÔNG THỂ THỰC HIỆN HÀNH ĐỘNG',
      DESCRIPTION: (displayName) =>
        `Không thể kick **${displayName}**. Đã xảy ra lỗi khi thực hiện. Vui lòng thử lại sau.`,
    },
    TIMEOUT: {
      TITLE: 'THỜI GIAN XÁC NHẬN ĐÃ HẾT',
      DESCRIPTION:
        'Bạn đã không phản hồi trong 30 giây. Lệnh đã bị hủy tự động.',
    },
    DM_MESSAGE: {
      TITLE: (guildName) => `BẠN ĐÃ BỊ KICK KHỎI ${guildName.toUpperCase()}`,
      DESCRIPTION: (guildName) =>
        `Bạn đã bị kick khỏi **${guildName}** bởi moderator. Bạn có thể tham gia lại máy chủ nếu có link mời.`,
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
      TITLE: 'YÊU CẦU ĐANG CHỜ XÁC NHẬN',
      DESCRIPTION: (displayName) =>
        `Yêu cầu ban **${displayName}** đang chờ xác nhận. Thành viên sẽ bị cấm vĩnh viễn khỏi máy chủ.`,
      MEMBER_FIELD: 'Thành viên',
      JOINED_FIELD: 'Tham gia',
      TOP_ROLE_FIELD: 'Vai trò cao nhất',
      ROLE_COUNT_FIELD: 'Số vai trò',
      ID_FIELD: 'ID',
      REASON_FIELD: 'Lý do',
    },
    CANCELLED: {
      TITLE: 'LỆNH ĐÃ ĐƯỢC HỦY',
      DESCRIPTION: (displayName) =>
        `Lệnh ban **${displayName}** đã được hủy. Không có thao tác nào được thực hiện.`,
    },
    SUCCESS: {
      TITLE: 'ĐÃ BAN',
      DESCRIPTION: (displayName) =>
        `**${displayName}** đã bị cấm vĩnh viễn khỏi máy chủ. Lệnh đã được thực hiện thành công.`,
      MEMBER_FIELD: 'Thành viên',
      ID_FIELD: 'ID',
      JOINED_FIELD: 'Đã tham gia',
      REASON_FIELD: 'Lý do',
    },
    EXECUTION_ERROR: {
      TITLE: 'KHÔNG THỂ THỰC HIỆN HÀNH ĐỘNG',
      DESCRIPTION: (displayName) =>
        `Không thể ban **${displayName}**. Đã xảy ra lỗi khi thực hiện. Vui lòng thử lại sau.`,
    },
    TIMEOUT: {
      TITLE: 'THỜI GIAN XÁC NHẬN ĐÃ HẾT',
      DESCRIPTION:
        'Bạn đã không phản hồi trong 30 giây. Lệnh đã bị hủy tự động.',
    },
    DM_MESSAGE: {
      TITLE: (guildName) => `BẠN ĐÃ BỊ BAN KHỎI ${guildName.toUpperCase()}`,
      DESCRIPTION: (guildName) =>
        `Bạn đã bị cấm vĩnh viễn khỏi **${guildName}** bởi moderator. Bạn không thể tham gia lại máy chủ này.`,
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
      TITLE: 'YÊU CẦU ĐANG CHỜ XÁC NHẬN',
      DESCRIPTION: (displayName, duration) =>
        `Yêu cầu timeout **${displayName}** trong **${duration}** đang chờ xác nhận.`,
      MEMBER_FIELD: 'Thành viên',
      DURATION_FIELD: 'Thời gian',
      REASON_FIELD: 'Lý do',
    },
    CANCELLED: {
      TITLE: 'LỆNH ĐÃ ĐƯỢC HỦY',
      DESCRIPTION: (displayName) =>
        `Lệnh timeout **${displayName}** đã được hủy. Không có thao tác nào được thực hiện.`,
    },
    SUCCESS: {
      TITLE: 'ĐÃ TIMEOUT',
      DESCRIPTION: (displayName, duration) =>
        `**${displayName}** đã bị timeout trong **${duration}**. Lệnh đã được thực hiện thành công.`,
      MEMBER_FIELD: 'Thành viên',
      DURATION_FIELD: 'Thời gian',
      REASON_FIELD: 'Lý do',
      EXPIRES_FIELD: 'Hết hạn',
    },
    EXECUTION_ERROR: {
      TITLE: 'KHÔNG THỂ THỰC HIỆN HÀNH ĐỘNG',
      DESCRIPTION: (displayName) =>
        `Không thể timeout **${displayName}**. Đã xảy ra lỗi khi thực hiện. Vui lòng thử lại sau.`,
    },
    TIMEOUT: {
      TITLE: 'THỜI GIAN XÁC NHẬN ĐÃ HẾT',
      DESCRIPTION:
        'Bạn đã không phản hồi trong 30 giây. Lệnh đã bị hủy tự động.',
    },
    DM_MESSAGE: {
      TITLE: (guildName) => `BẠN ĐÃ BỊ TIMEOUT TẠI ${guildName.toUpperCase()}`,
      DESCRIPTION: (guildName, duration) =>
        `Bạn đã bị timeout tại **${guildName}** trong **${duration}** bởi moderator. Bạn sẽ không thể tham gia hoạt động trong khoảng thời gian này.`,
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
      TITLE: 'YÊU CẦU ĐANG CHỜ XÁC NHẬN',
      DESCRIPTION: (channelName) =>
        `Yêu cầu khóa kênh **${channelName}** đang chờ xác nhận. Kênh sẽ bị khóa và chỉ Quản trị viên mới có thể gửi tin nhắn.`,
      CHANNEL_FIELD: 'Kênh',
      REASON_FIELD: 'Lý do',
    },
    CANCELLED: {
      TITLE: 'LỆNH ĐÃ ĐƯỢC HỦY',
      DESCRIPTION: (channelName) =>
        `Lệnh khóa kênh **${channelName}** đã được hủy. Không có thao tác nào được thực hiện.`,
    },
    SUCCESS: {
      TITLE: 'ĐÃ KHÓA KÊNH',
      DESCRIPTION: (channelName) =>
        `Kênh **${channelName}** đã bị khóa thành công. Chỉ Quản trị viên mới có thể gửi tin nhắn.`,
      CHANNEL_FIELD: 'Kênh',
      REASON_FIELD: 'Lý do',
    },
    EXECUTION_ERROR: {
      TITLE: 'KHÔNG THỂ THỰC HIỆN HÀNH ĐỘNG',
      DESCRIPTION: (channelName) =>
        `Không thể khóa kênh **${channelName}**. Đã xảy ra lỗi khi thực hiện. Vui lòng thử lại sau.`,
    },
    TIMEOUT: {
      TITLE: 'THỜI GIAN XÁC NHẬN ĐÃ HẾT',
      DESCRIPTION:
        'Bạn đã không phản hồi trong 30 giây. Lệnh đã bị hủy tự động.',
    },
  },

  UNLOCK: {
    CONFIRMATION: {
      TITLE: 'YÊU CẦU ĐANG CHỜ XÁC NHẬN',
      DESCRIPTION: (channelName) =>
        `Yêu cầu mở khóa kênh **${channelName}** đang chờ xác nhận. Kênh sẽ được mở khóa và mọi người có thể gửi tin nhắn.`,
      CHANNEL_FIELD: 'Kênh',
      REASON_FIELD: 'Lý do',
    },
    CANCELLED: {
      TITLE: 'LỆNH ĐÃ ĐƯỢC HỦY',
      DESCRIPTION: (channelName) =>
        `Lệnh mở khóa kênh **${channelName}** đã được hủy. Không có thao tác nào được thực hiện.`,
    },
    SUCCESS: {
      TITLE: 'ĐÃ MỞ KHÓA KÊNH',
      DESCRIPTION: (channelName) =>
        `Kênh **${channelName}** đã được mở khóa thành công. Mọi người có thể gửi tin nhắn.`,
      CHANNEL_FIELD: 'Kênh',
      REASON_FIELD: 'Lý do',
    },
    EXECUTION_ERROR: {
      TITLE: 'KHÔNG THỂ THỰC HIỆN HÀNH ĐỘNG',
      DESCRIPTION: (channelName) =>
        `Không thể mở khóa kênh **${channelName}**. Đã xảy ra lỗi khi thực hiện. Vui lòng thử lại sau.`,
    },
    TIMEOUT: {
      TITLE: 'THỜI GIAN XÁC NHẬN ĐÃ HẾT',
      DESCRIPTION:
        'Bạn đã không phản hồi trong 30 giây. Lệnh đã bị hủy tự động.',
    },
  },

  // Ban list command - Format: INFO
  BANLIST: {
    EMPTY: {
      TITLE: 'DANH SÁCH ĐANG ĐƯỢC HIỂN THỊ',
      DESCRIPTION: 'Máy chủ này chưa có ai bị ban. Danh sách hiện tại trống.',
    },
    LIST: {
      TITLE: 'DANH SÁCH ĐANG ĐƯỢC HIỂN THỊ',
      DESCRIPTION: (count) =>
        `Có **${count}** thành viên bị ban trong máy chủ. Danh sách được hiển thị bên dưới.`,
      USER_FIELD: 'Người dùng',
      REASON_FIELD: 'Lý do',
      DATE_FIELD: 'Ngày ban',
    },
  },

  // Unban command
  UNBAN: {
    SUCCESS: {
      TITLE: 'ĐÃ UNBAN',
      DESCRIPTION: (userTag) =>
        `**${userTag}** đã được bỏ ban thành công. Thành viên có thể tham gia lại máy chủ.`,
      USER_FIELD: 'Người dùng',
      ID_FIELD: 'ID',
      REASON_FIELD: 'Lý do',
    },
    NOT_BANNED: {
      TITLE: 'KHÔNG THỂ XỬ LÝ ĐỐI TƯỢNG',
      DESCRIPTION: (userTag) =>
        `**${userTag}** không có trong danh sách ban. Vui lòng kiểm tra lại.`,
    },
    EXECUTION_ERROR: {
      TITLE: 'KHÔNG THỂ THỰC HIỆN HÀNH ĐỘNG',
      DESCRIPTION: (userTag) =>
        `Không thể unban **${userTag}**. Đã xảy ra lỗi khi thực hiện. Vui lòng thử lại sau.`,
    },
  },

  // System errors - Format: KHÔNG THỂ + [verb]
  SYSTEM: {
    ERROR: {
      TITLE: 'KHÔNG THỂ XỬ LÝ YÊU CẦU',
      DESCRIPTION:
        'Đã xảy ra lỗi không mong muốn khi xử lý lệnh. Vui lòng thử lại sau hoặc liên hệ Quản trị viên để được hỗ trợ.',
    },
  },

  // Timeout list command - Format: INFO
  TIMEOUTLIST: {
    EMPTY: {
      TITLE: 'DANH SÁCH ĐANG ĐƯỢC HIỂN THỊ',
      DESCRIPTION:
        'Hiện tại không có thành viên nào đang bị timeout. Danh sách trống.',
    },
    LIST: {
      TITLE: 'DANH SÁCH ĐANG ĐƯỢC HIỂN THỊ',
      DESCRIPTION: (count) =>
        `Có **${count}** thành viên đang bị timeout. Danh sách được hiển thị bên dưới.`,
      USER_FIELD: 'Người dùng',
      REASON_FIELD: 'Lý do',
      EXPIRES_FIELD: 'Hết hạn',
    },
    NOT_FOUND: {
      TITLE: 'KHÔNG THỂ TÌM THẤY THÀNH VIÊN',
      DESCRIPTION:
        'Không tìm thấy thành viên bị timeout. Vui lòng kiểm tra lại.',
    },
    INVALID_SYNTAX: {
      TITLE: 'KHÔNG THỂ XỬ LÝ LỆNH',
      DESCRIPTION: (command) =>
        `Cú pháp lệnh không đúng. Vui lòng sử dụng: \`${command}\``,
    },
  },

  // Button labels
  BUTTONS: {
    CONFIRM: 'Xác nhận',
    CANCEL: 'Hủy',
  },
};
