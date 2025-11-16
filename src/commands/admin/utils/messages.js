// Admin Commands Messages Constants
// All embed titles and descriptions for consistent messaging across admin commands
// Format: Titles ALL CAPS, Vietnamese only, following standardized patterns

export const MESSAGES = {
  // Common permission errors - Format: KHÔNG THỂ + [verb]
  PERMISSIONS: {
    NO_PERMISSION: {
      TITLE: 'KHÔNG CÓ QUYỀN',
      DESCRIPTION: (permissionName) => `Bạn không có quyền ${permissionName} để sử dụng lệnh này. Vui lòng thử lại hoặc liên hệ Quản Trị Viên.`
    },
    ADMINISTRATOR: {
      TITLE: 'KHÔNG THỂ THỰC HIỆN LỆNH',
      DESCRIPTION:
        'Bạn không có quyền thực hiện lệnh này. Vui lòng liên hệ Quản trị viên để được hỗ trợ.'
    },
    MANAGE_MESSAGES: {
      TITLE: 'KHÔNG THỂ THỰC HIỆN LỆNH',
      DESCRIPTION:
        'Bạn không có quyền quản lý tin nhắn. Vui lòng liên hệ Quản trị viên để được hỗ trợ.'
    },
    KICK_MEMBERS: {
      TITLE: 'KHÔNG THỂ THỰC HIỆN LỆNH',
      DESCRIPTION:
        'Bạn không có quyền quản lý thành viên. Vui lòng liên hệ Quản trị viên để được hỗ trợ.'
    },
    BAN_MEMBERS: {
      TITLE: 'KHÔNG THỂ THỰC HIỆN LỆNH',
      DESCRIPTION:
        'Bạn không có quyền cấm thành viên. Vui lòng liên hệ Quản trị viên để được hỗ trợ.'
    },
    BOT_KICK_PERMISSION: {
      TITLE: 'KHÔNG THỂ THỰC HIỆN HÀNH ĐỘNG',
      DESCRIPTION: 'Bot không có quyền đuổi thành viên. Vui lòng cấp quyền cho Bot và thử lại.'
    },
    BOT_BAN_PERMISSION: {
      TITLE: 'KHÔNG THỂ THỰC HIỆN HÀNH ĐỘNG',
      DESCRIPTION: 'Bot không có quyền cấm thành viên. Vui lòng cấp quyền cho Bot và thử lại.'
    },
    MODERATE_MEMBERS: {
      TITLE: 'THIẾU QUYỀN',
      DESCRIPTION: 'Bạn cần có quyền **Hạn chế thành viên** để thực hiện lệnh này.'
    },
    BOT_MODERATE_PERMISSION: {
      TITLE: 'THIẾU QUYỀN',
      DESCRIPTION: 'Bot cần có quyền **Hạn chế thành viên** để thực hiện lệnh này.'
    }
  },

  // Common validation errors - Format: KHÔNG THỂ + [verb]
  VALIDATION: {
    INVALID_SYNTAX: {
      TITLE: 'KHÔNG THỂ XỬ LÝ LỆNH',
      DESCRIPTION: (command, example) =>
        `Cú pháp lệnh không đúng. Vui lòng sử dụng:\n**Cách dùng:** \`${command}\`\n**Ví dụ:** \`${example}\``
    },
    INVALID_AMOUNT: {
      TITLE: 'KHÔNG THỂ XỬ LÝ SỐ LƯỢNG',
      DESCRIPTION: 'Số lượng tin nhắn cần xóa phải nằm trong khoảng 1-300. Vui lòng nhập số hợp lệ.'
    },
    INVALID_TARGET: {
      TITLE: 'KHÔNG THỂ XỬ LÝ ĐỐI TƯỢNG',
      DESCRIPTION: reason => reason
    },
    ALREADY_BANNED: {
      TITLE: 'KHÔNG THỂ XỬ LÝ ĐỐI TƯỢNG',
      DESCRIPTION: 'Thành viên này đã bị cấm vĩnh viễn trước đó. Vui lòng kiểm tra danh sách cấm.'
    },
    NOT_FOUND: {
      TITLE: 'KHÔNG THỂ TÌM THẤY THÀNH VIÊN',
      DESCRIPTION: 'Thành viên không tồn tại trong máy chủ. Vui lòng kiểm tra lại và thử lại.'
    },
    ROLE_HIERARCHY: {
      TITLE: 'KHÔNG THỂ THỰC HIỆN HÀNH ĐỘNG',
      DESCRIPTION: target =>
        `Bạn không thể ${target} thành viên có vai trò cao hơn hoặc bằng bạn. Vui lòng kiểm tra lại vai trò.`
    },
    BOT_ROLE_HIERARCHY: {
      TITLE: 'KHÔNG THỂ THỰC HIỆN HÀNH ĐỘNG',
      DESCRIPTION: target =>
        `Bot không thể ${target} thành viên có vai trò cao hơn hoặc bằng Bot. Vui lòng điều chỉnh vai trò của Bot.`
    },
    BOT_CANNOT_TARGET: {
      TITLE: 'KHÔNG THỂ THỰC HIỆN HÀNH ĐỘNG',
      DESCRIPTION: target =>
        `Bot không thể ${target} thành viên này. Vui lòng kiểm tra lại quyền của Bot.`
    },
    INVALID_DURATION: {
      TITLE: 'KHÔNG HỢP LỆ',
      DESCRIPTION: 'Thời gian không hợp lệ. Vui lòng nhập thời gian theo định dạng đúng.'
    },
    MAX_DURATION_EXCEEDED: {
      TITLE: 'KHÔNG HỢP LỆ',
      DESCRIPTION: 'Thời gian tối đa là 28 ngày. Vui lòng nhập thời gian ngắn hơn.'
    },
    CANNOT_TARGET_BOT: {
      TITLE: 'KHÔNG HỢP LỆ',
      DESCRIPTION: 'Không thể hạn chế bot.'
    },
    CANNOT_TARGET_SELF: {
      TITLE: 'KHÔNG HỢP LỆ',
      DESCRIPTION: 'Không thể hạn chế chính mình.'
    },
    ALREADY_TIMED_OUT: {
      TITLE: 'KHÔNG HỢP LỆ',
      DESCRIPTION: 'Thành viên này đã bị hạn chế.'
    },
    NOT_TIMED_OUT: {
      TITLE: 'KHÔNG HỢP LỆ',
      DESCRIPTION: 'Thành viên này không bị hạn chế.'
    }
  },

  // Ping command - Format: INFO/WARNING
  PING: {
    CHECKING: {
      TITLE: 'HỆ THỐNG ĐANG XỬ LÝ',
      DESCRIPTION: 'Đang kiểm tra độ trễ của Bot. Vui lòng đợi trong giây lát.'
    },
    RESULT: {
      TITLE: 'THÔNG TIN ĐANG ĐƯỢC HIỂN THỊ',
      DESCRIPTION: 'Kết quả kiểm tra độ trễ của Bot.',
      MESSAGE_LATENCY: 'Độ trễ tin nhắn',
      API_LATENCY: 'Độ trễ API'
    }
  },

  // Clear command - Format: SUCCESS
  CLEAR: {
    SUCCESS: {
      TITLE: 'ĐÃ XÓA TIN NHẮN',
      DESCRIPTION: count =>
        `Đã xóa thành công **${count}** tin nhắn. Hệ thống đã hoàn tất thao tác.`,
      USER_FIELD: 'Người dùng'
    }
  },

  // Kick command
  KICK: {
    CONFIRMATION: {
      TITLE: 'YÊU CẦU ĐANG CHỜ XÁC NHẬN',
      DESCRIPTION: displayName =>
        `Yêu cầu đuổi **${displayName}** đang chờ xác nhận. Thành viên sẽ bị đuổi khỏi máy chủ và có thể tham gia lại bằng liên kết mời.`,
      MEMBER_FIELD: 'Thành viên',
      JOINED_FIELD: 'Tham gia',
      TOP_ROLE_FIELD: 'Vai trò cao nhất',
      ROLE_COUNT_FIELD: 'Số vai trò',
      ID_FIELD: 'ID',
      REASON_FIELD: 'Lý do'
    },
    CANCELLED: {
      TITLE: 'LỆNH ĐÃ ĐƯỢC HỦY',
      DESCRIPTION: displayName =>
        `Lệnh đuổi **${displayName}** đã được hủy. Không có thao tác nào được thực hiện.`
    },
    SUCCESS: {
      TITLE: 'ĐÃ KICK',
      DESCRIPTION: displayName =>
        `**${displayName}** đã bị đuổi khỏi máy chủ thành công. Thành viên có thể tham gia lại bằng liên kết mời.`,
      MEMBER_FIELD: 'Thành viên',
      ID_FIELD: 'ID',
      JOINED_FIELD: 'Đã tham gia',
      REASON_FIELD: 'Lý do'
    },
    EXECUTION_ERROR: {
      TITLE: 'KHÔNG THỂ THỰC HIỆN HÀNH ĐỘNG',
      DESCRIPTION: displayName =>
        `Không thể đuổi **${displayName}**. Đã xảy ra lỗi khi thực hiện. Vui lòng thử lại sau.`
    },
    TIMEOUT: {
      TITLE: 'THỜI GIAN XÁC NHẬN ĐÃ HẾT',
      DESCRIPTION: 'Bạn đã không phản hồi trong 30 giây. Lệnh đã bị hủy tự động.'
    },
    DM_MESSAGE: {
      TITLE: guildName => `BẠN ĐÃ BỊ KICK KHỎI ${guildName.toUpperCase()}`,
      DESCRIPTION: guildName =>
        `Bạn đã bị đuổi khỏi **${guildName}**. Bạn có thể tham gia lại máy chủ nếu có liên kết mời.`,
      GUILD_FIELD: 'Máy chủ',
      MODERATOR_FIELD: 'Người điều hành',
      REASON_FIELD: 'Lý do',
      REJOIN_FIELD: 'Tham gia lại',
      REJOIN_VALUE: 'Bạn có thể tham gia lại máy chủ nếu có liên kết mời.'
    }
  },

  // Ban command
  BAN: {
    CONFIRMATION: {
      TITLE: 'YÊU CẦU ĐANG CHỜ XÁC NHẬN',
      DESCRIPTION: displayName =>
        `Yêu cầu cấm **${displayName}** đang chờ xác nhận. Thành viên sẽ bị cấm vĩnh viễn khỏi máy chủ.`,
      MEMBER_FIELD: 'Thành viên',
      JOINED_FIELD: 'Tham gia',
      TOP_ROLE_FIELD: 'Vai trò cao nhất',
      ROLE_COUNT_FIELD: 'Số vai trò',
      ID_FIELD: 'ID',
      REASON_FIELD: 'Lý do'
    },
    CANCELLED: {
      TITLE: 'LỆNH ĐÃ ĐƯỢC HỦY',
      DESCRIPTION: displayName =>
        `Lệnh cấm **${displayName}** đã được hủy. Không có thao tác nào được thực hiện.`
    },
    SUCCESS: {
      TITLE: 'ĐÃ BAN',
      DESCRIPTION: displayName =>
        `**${displayName}** đã bị cấm vĩnh viễn khỏi máy chủ. Lệnh đã được thực hiện thành công.`,
      MEMBER_FIELD: 'Thành viên',
      ID_FIELD: 'ID',
      JOINED_FIELD: 'Đã tham gia',
      REASON_FIELD: 'Lý do'
    },
    EXECUTION_ERROR: {
      TITLE: 'KHÔNG THỂ THỰC HIỆN HÀNH ĐỘNG',
      DESCRIPTION: displayName =>
        `Không thể cấm **${displayName}**. Đã xảy ra lỗi khi thực hiện. Vui lòng thử lại sau.`
    },
    TIMEOUT: {
      TITLE: 'THỜI GIAN XÁC NHẬN ĐÃ HẾT',
      DESCRIPTION: 'Bạn đã không phản hồi trong 30 giây. Lệnh đã bị hủy tự động.'
    },
    DM_MESSAGE: {
      TITLE: guildName => `BẠN ĐÃ BỊ BAN KHỎI ${guildName.toUpperCase()}`,
      DESCRIPTION: guildName =>
        `Bạn đã bị cấm vĩnh viễn khỏi **${guildName}** bởi người điều hành. Bạn không thể tham gia lại máy chủ này.`,
      GUILD_FIELD: 'Máy chủ',
      MODERATOR_FIELD: 'Người điều hành',
      REASON_FIELD: 'Lý do',
      APPEAL_FIELD: 'Kháng cáo',
      APPEAL_VALUE: 'Không thể kháng cáo lệnh cấm vĩnh viễn.'
    }
  },

  // Timeout command
  TIMEOUT: {
    CONFIRMATION: {
      TITLE: 'YÊU CẦU ĐANG CHỜ XÁC NHẬN',
      DESCRIPTION: (displayName, duration) =>
        `Yêu cầu hạn chế **${displayName}** trong **${duration}** đang chờ xác nhận.`,
      MEMBER_FIELD: 'Thành viên',
      DURATION_FIELD: 'Thời gian',
      REASON_FIELD: 'Lý do'
    },
    CANCELLED: {
      TITLE: 'LỆNH ĐÃ ĐƯỢC HỦY',
      DESCRIPTION: displayName =>
        `Lệnh hạn chế **${displayName}** đã được hủy. Không có thao tác nào được thực hiện.`
    },
    SUCCESS: {
      TITLE: 'ĐÃ TIMEOUT',
      DESCRIPTION: (displayName, duration) =>
        `**${displayName}** đã bị hạn chế trong **${duration}**. Lệnh đã được thực hiện thành công.`,
      MEMBER_FIELD: 'Thành viên',
      DURATION_FIELD: 'Thời gian',
      REASON_FIELD: 'Lý do',
      EXPIRES_FIELD: 'Hết hạn'
    },
    EXECUTION_ERROR: {
      TITLE: 'KHÔNG THỂ THỰC HIỆN HÀNH ĐỘNG',
      DESCRIPTION: displayName =>
        `Không thể hạn chế **${displayName}**. Đã xảy ra lỗi khi thực hiện. Vui lòng thử lại sau.`
    },
    TIMEOUT: {
      TITLE: 'THỜI GIAN XÁC NHẬN ĐÃ HẾT',
      DESCRIPTION: 'Bạn đã không phản hồi trong 30 giây. Lệnh đã bị hủy tự động.'
    },
    DM_MESSAGE: {
      TITLE: guildName => `BẠN ĐÃ BỊ HẠN CHẾ TẠI ${guildName.toUpperCase()}`,
      DESCRIPTION: (guildName, duration) =>
        `Bạn đã bị hạn chế tại **${guildName}** trong **${duration}**. Bạn sẽ không thể tham gia hoạt động trong khoảng thời gian này.`,
      GUILD_FIELD: 'Máy chủ',
      MODERATOR_FIELD: 'Người điều hành',
      DURATION_FIELD: 'Thời gian',
      REASON_FIELD: 'Lý do',
      EXPIRES_FIELD: 'Hết hạn'
    }
  },

  // Untimeout command
  UNTIMEOUT: {
    CONFIRMATION: {
      TITLE: 'XÁC NHẬN GỠ HẠN CHẾ',
      DESCRIPTION: userMention =>
        `**${userMention}** sẽ được gỡ hạn chế và có thể gửi tin nhắn, phản ứng và tham gia kênh thoại trở lại.`,
      MEMBER_FIELD: 'Thành viên',
      REMAINING_TIME_FIELD: 'Thời gian còn lại',
      REASON_FIELD: 'Lý do gỡ'
    },
    CANCELLED: {
      TITLE: 'ĐÃ HỦY',
      DESCRIPTION: userMention => `Đã hủy lệnh gỡ hạn chế **${userMention}**.`
    },
    SUCCESS: {
      TITLE: 'ĐÃ GỠ HẠN CHẾ',
      DESCRIPTION: userMention => `**${userMention}** đã được gỡ hạn chế thành công.`,
      MEMBER_FIELD: 'Thành viên',
      TIMED_OUT_DURATION_FIELD: 'Thời gian đã hạn chế',
      REASON_FIELD: 'Lý do gỡ'
    },
    EXECUTION_ERROR: {
      TITLE: 'LỖI',
      DESCRIPTION: (userMention, errorMessage) =>
        `Không thể gỡ hạn chế **${userMention}**. Vui lòng thử lại sau.\n\n**Chi tiết lỗi:** ${errorMessage}`
    },
    TIMEOUT: {
      TITLE: 'HẾT THỜI GIAN',
      DESCRIPTION: 'Bạn đã không phản hồi trong 30 giây. Lệnh đã bị hủy.'
    }
  },

  // Ban list command - Format: INFO
  BANLIST: {
    EMPTY: {
      TITLE: 'DANH SÁCH ĐANG ĐƯỢC HIỂN THỊ',
      DESCRIPTION: 'Máy chủ này chưa có ai bị cấm. Danh sách hiện tại trống.'
    },
    LIST: {
      TITLE: 'DANH SÁCH ĐANG ĐƯỢC HIỂN THỊ',
      DESCRIPTION: count =>
        `Có **${count}** thành viên bị cấm trong máy chủ. Danh sách được hiển thị bên dưới.`,
      USER_FIELD: 'Người dùng',
      REASON_FIELD: 'Lý do',
      DATE_FIELD: 'Ngày cấm'
    }
  },

  // Unban command
  UNBAN: {
    SUCCESS: {
      TITLE: 'ĐÃ BỎ CẤM',
      DESCRIPTION: userTag =>
        `**${userTag}** đã được bỏ cấm thành công. Thành viên có thể tham gia lại máy chủ.`,
      USER_FIELD: 'Người dùng',
      ID_FIELD: 'ID',
      REASON_FIELD: 'Lý do'
    },
    NOT_BANNED: {
      TITLE: 'KHÔNG THỂ XỬ LÝ ĐỐI TƯỢNG',
      DESCRIPTION: userTag => `**${userTag}** không có trong danh sách cấm. Vui lòng kiểm tra lại.`
    },
    EXECUTION_ERROR: {
      TITLE: 'KHÔNG THỂ THỰC HIỆN HÀNH ĐỘNG',
      DESCRIPTION: userTag =>
        `Không thể bỏ cấm **${userTag}**. Đã xảy ra lỗi khi thực hiện. Vui lòng thử lại sau.`
    }
  },

  // System errors - Format: KHÔNG THỂ + [verb]
  SYSTEM: {
    ERROR: {
      TITLE: 'KHÔNG THỂ XỬ LÝ YÊU CẦU',
      DESCRIPTION:
        'Đã xảy ra lỗi không mong muốn khi xử lý lệnh. Vui lòng thử lại sau hoặc liên hệ Quản trị viên để được hỗ trợ.'
    }
  },

  // Timeout list command - Format: INFO
  TIMEOUTLIST: {
    EMPTY: {
      TITLE: 'DANH SÁCH ĐANG ĐƯỢC HIỂN THỊ',
      DESCRIPTION: 'Hiện tại không có thành viên nào đang bị hạn chế. Danh sách trống.'
    },
    LIST: {
      TITLE: 'DANH SÁCH ĐANG ĐƯỢC HIỂN THỊ',
      DESCRIPTION: count =>
        `Có **${count}** thành viên đang bị hạn chế. Danh sách được hiển thị bên dưới.`,
      USER_FIELD: 'Người dùng',
      REASON_FIELD: 'Lý do',
      EXPIRES_FIELD: 'Hết hạn'
    },
    NOT_FOUND: {
      TITLE: 'KHÔNG THỂ TÌM THẤY THÀNH VIÊN',
      DESCRIPTION: 'Không tìm thấy thành viên bị hạn chế. Vui lòng kiểm tra lại.'
    },
    INVALID_SYNTAX: {
      TITLE: 'KHÔNG THỂ XỬ LÝ LỆNH',
      DESCRIPTION: command => `Cú pháp lệnh không đúng. Vui lòng sử dụng: \`${command}\``
    }
  },

  // Button labels
  LOCK: {
    SUCCESS: {
      TITLE: 'ĐÃ KHÓA KÊNH',
      DESCRIPTION: channelMention => `Kênh ${channelMention} đã được khóa thành công.`,
      REASON_FIELD: 'Lý do khóa'
    },
    EXECUTION_ERROR: {
      TITLE: 'LỖI',
      DESCRIPTION: 'Không thể khóa kênh. Vui lòng thử lại sau.'
    }
  },

  UNLOCK: {
    SUCCESS: {
      TITLE: 'ĐÃ MỞ KHÓA KÊNH',
      DESCRIPTION: channelMention => `Kênh ${channelMention} đã được mở khóa thành công.`,
      REASON_FIELD: 'Lý do mở khóa'
    },
    EXECUTION_ERROR: {
      TITLE: 'LỖI',
      DESCRIPTION: 'Không thể mở khóa kênh. Vui lòng thử lại sau.'
    }
  },

  BUTTONS: {
    CONFIRM: 'Xác nhận',
    CANCEL: 'Hủy'
  }
};
