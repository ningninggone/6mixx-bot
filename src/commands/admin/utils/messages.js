// Admin Commands Messages Constants
// All embed titles and descriptions for consistent messaging across admin commands
// Format: Titles ALL CAPS, Vietnamese only, following standardized patterns

export const MESSAGES = {
  // Common permission errors - Format: KHÔNG THỂ + [verb]
  PERMISSIONS: {
    NO_PERMISSION: {
      title: 'KHÔNG CÓ QUYỀN',
      description: permissionName =>
        `Bạn không có quyền ${permissionName} để sử dụng lệnh này. Vui lòng thử lại hoặc liên hệ Quản Trị Viên.`
    },
    ADMINISTRATOR: {
      title: 'KHÔNG THỂ THỰC HIỆN LỆNH',
      description:
        'Bạn không có quyền thực hiện lệnh này. Vui lòng liên hệ Quản trị viên để được hỗ trợ.'
    },
    MANAGE_MESSAGES: {
      title: 'KHÔNG THỂ THỰC HIỆN LỆNH',
      description:
        'Bạn không có quyền quản lý tin nhắn. Vui lòng liên hệ Quản trị viên để được hỗ trợ.'
    },
    KICK_MEMBERS: {
      title: 'KHÔNG THỂ THỰC HIỆN LỆNH',
      description:
        'Bạn không có quyền quản lý thành viên. Vui lòng liên hệ Quản trị viên để được hỗ trợ.'
    },
    BAN_MEMBERS: {
      title: 'KHÔNG THỂ THỰC HIỆN LỆNH',
      description:
        'Bạn không có quyền cấm thành viên. Vui lòng liên hệ Quản trị viên để được hỗ trợ.'
    },
    BOT_KICK_PERMISSION: {
      title: 'KHÔNG THỂ THỰC HIỆN HÀNH ĐỘNG',
      description: 'Bot không có quyền đuổi thành viên. Vui lòng cấp quyền cho Bot và thử lại.'
    },
    BOT_BAN_PERMISSION: {
      title: 'KHÔNG THỂ THỰC HIỆN HÀNH ĐỘNG',
      description: 'Bot không có quyền cấm thành viên. Vui lòng cấp quyền cho Bot và thử lại.'
    },
    MODERATE_MEMBERS: {
      title: 'THIẾU QUYỀN',
      description: 'Bạn cần có quyền **Hạn chế thành viên** để thực hiện lệnh này.'
    },
    BOT_MODERATE_PERMISSION: {
      title: 'THIẾU QUYỀN',
      description: 'Bot cần có quyền **Hạn chế thành viên** để thực hiện lệnh này.'
    }
  },

  // Common validation errors - Format: KHÔNG THỂ + [verb]
  VALIDATION: {
    INVALID_SYNTAX: {
      title: 'KHÔNG THỂ XỬ LÝ LỆNH',
      description: (command, example) =>
        `Cú pháp lệnh không đúng. Vui lòng sử dụng:\n**Cách dùng:** \`${command}\`\n**Ví dụ:** \`${example}\``
    },
    INVALID_AMOUNT: {
      title: 'KHÔNG THỂ XỬ LÝ SỐ LƯỢNG',
      description: 'Số lượng tin nhắn cần xóa phải nằm trong khoảng 1-300. Vui lòng nhập số hợp lệ.'
    },
    INVALID_TARGET: {
      title: 'KHÔNG THỂ XỬ LÝ ĐỐI TƯỢNG',
      description: reason => reason
    },
    ALREADY_BANNED: {
      title: 'KHÔNG THỂ XỬ LÝ ĐỐI TƯỢNG',
      description: 'Thành viên này đã bị cấm vĩnh viễn trước đó. Vui lòng kiểm tra danh sách cấm.'
    },
    NOT_FOUND: {
      title: 'KHÔNG THỂ TÌM THẤY THÀNH VIÊN',
      description: 'Thành viên không tồn tại trong máy chủ. Vui lòng kiểm tra lại và thử lại.'
    },
    ROLE_HIERARCHY: {
      title: 'KHÔNG THỂ THỰC HIỆN HÀNH ĐỘNG',
      description: target =>
        `Bạn không thể ${target} thành viên có vai trò cao hơn hoặc bằng bạn. Vui lòng kiểm tra lại vai trò.`
    },
    BOT_ROLE_HIERARCHY: {
      title: 'KHÔNG THỂ THỰC HIỆN HÀNH ĐỘNG',
      description: target =>
        `Bot không thể ${target} thành viên có vai trò cao hơn hoặc bằng Bot. Vui lòng điều chỉnh vai trò của Bot.`
    },
    BOT_CANNOT_TARGET: {
      title: 'KHÔNG THỂ THỰC HIỆN HÀNH ĐỘNG',
      description: target =>
        `Bot không thể ${target} thành viên này. Vui lòng kiểm tra lại quyền của Bot.`
    },
    INVALID_DURATION: {
      title: 'KHÔNG HỢP LỆ',
      description: 'Thời gian không hợp lệ. Vui lòng nhập thời gian theo định dạng đúng.'
    },
    MAX_DURATION_EXCEEDED: {
      title: 'KHÔNG HỢP LỆ',
      description: 'Thời gian tối đa là 28 ngày. Vui lòng nhập thời gian ngắn hơn.'
    },
    CANNOT_TARGET_BOT: {
      title: 'KHÔNG HỢP LỆ',
      description: 'Không thể hạn chế bot.'
    },
    CANNOT_TARGET_SELF: {
      title: 'KHÔNG HỢP LỆ',
      description: 'Không thể hạn chế chính mình.'
    },
    ALREADY_TIMED_OUT: {
      title: 'KHÔNG HỢP LỆ',
      description: 'Thành viên này đã bị hạn chế.'
    },
    NOT_TIMED_OUT: {
      title: 'KHÔNG HỢP LỆ',
      description: 'Thành viên này không bị hạn chế.'
    }
  },

  // Ping command - Format: INFO/WARNING
  PING: {
    CHECKING: {
      title: 'HỆ THỐNG ĐANG XỬ LÝ',
      description: 'Đang kiểm tra độ trễ của Bot. Vui lòng đợi trong giây lát.'
    },
    RESULT: {
      title: 'THÔNG TIN ĐANG ĐƯỢC HIỂN THỊ',
      description: 'Kết quả kiểm tra độ trễ của Bot.',
      MESSAGE_LATENCY: 'Độ trễ tin nhắn',
      API_LATENCY: 'Độ trễ API'
    }
  },

  // Clear command - Format: SUCCESS
  CLEAR: {
    SUCCESS: {
      title: 'ĐÃ XÓA TIN NHẮN',
      description: count =>
        `Đã xóa thành công **${count}** tin nhắn. Hệ thống đã hoàn tất thao tác.`,
      USER_FIELD: 'Người dùng'
    }
  },

  // Kick command
  KICK: {
    CONFIRMATION: {
      title: 'YÊU CẦU ĐANG CHỜ XÁC NHẬN',
      description: displayName =>
        `Yêu cầu đuổi **${displayName}** đang chờ xác nhận. Thành viên sẽ bị đuổi khỏi máy chủ và có thể tham gia lại bằng liên kết mời.`,
      MEMBER_FIELD: 'Thành viên',
      JOINED_FIELD: 'Tham gia',
      TOP_ROLE_FIELD: 'Vai trò cao nhất',
      ROLE_COUNT_FIELD: 'Số vai trò',
      ID_FIELD: 'ID',
      REASON_FIELD: 'Lý do'
    },
    CANCELLED: {
      title: 'LỆNH ĐÃ ĐƯỢC HỦY',
      description: displayName =>
        `Lệnh đuổi **${displayName}** đã được hủy. Không có thao tác nào được thực hiện.`
    },
    SUCCESS: {
      title: 'ĐÃ KICK',
      description: displayName =>
        `**${displayName}** đã bị đuổi khỏi máy chủ thành công. Thành viên có thể tham gia lại bằng liên kết mời.`,
      MEMBER_FIELD: 'Thành viên',
      ID_FIELD: 'ID',
      JOINED_FIELD: 'Đã tham gia',
      REASON_FIELD: 'Lý do'
    },
    EXECUTION_ERROR: {
      title: 'KHÔNG THỂ THỰC HIỆN HÀNH ĐỘNG',
      description: displayName =>
        `Không thể đuổi **${displayName}**. Đã xảy ra lỗi khi thực hiện. Vui lòng thử lại sau.`
    },
    TIMEOUT: {
      title: 'THỜI GIAN XÁC NHẬN ĐÃ HẾT',
      description: 'Bạn đã không phản hồi trong 30 giây. Lệnh đã bị hủy tự động.'
    },
    DM_MESSAGE: {
      title: guildName => `BẠN ĐÃ BỊ KICK KHỎI ${guildName.toUpperCase()}`,
      description: guildName =>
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
      title: 'YÊU CẦU ĐANG CHỜ XÁC NHẬN',
      description: displayName =>
        `Yêu cầu cấm **${displayName}** đang chờ xác nhận. Thành viên sẽ bị cấm vĩnh viễn khỏi máy chủ.`,
      MEMBER_FIELD: 'Thành viên',
      JOINED_FIELD: 'Tham gia',
      TOP_ROLE_FIELD: 'Vai trò cao nhất',
      ROLE_COUNT_FIELD: 'Số vai trò',
      ID_FIELD: 'ID',
      REASON_FIELD: 'Lý do'
    },
    CANCELLED: {
      title: 'LỆNH ĐÃ ĐƯỢC HỦY',
      description: displayName =>
        `Lệnh cấm **${displayName}** đã được hủy. Không có thao tác nào được thực hiện.`
    },
    SUCCESS: {
      title: 'ĐÃ BAN',
      description: displayName =>
        `**${displayName}** đã bị cấm vĩnh viễn khỏi máy chủ. Lệnh đã được thực hiện thành công.`,
      MEMBER_FIELD: 'Thành viên',
      ID_FIELD: 'ID',
      JOINED_FIELD: 'Đã tham gia',
      REASON_FIELD: 'Lý do'
    },
    EXECUTION_ERROR: {
      title: 'KHÔNG THỂ THỰC HIỆN HÀNH ĐỘNG',
      description: displayName =>
        `Không thể cấm **${displayName}**. Đã xảy ra lỗi khi thực hiện. Vui lòng thử lại sau.`
    },
    TIMEOUT: {
      title: 'THỜI GIAN XÁC NHẬN ĐÃ HẾT',
      description: 'Bạn đã không phản hồi trong 30 giây. Lệnh đã bị hủy tự động.'
    },
    DM_MESSAGE: {
      title: guildName => `BẠN ĐÃ BỊ BAN KHỎI ${guildName.toUpperCase()}`,
      description: guildName =>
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
      title: 'YÊU CẦU ĐANG CHỜ XÁC NHẬN',
      description: (displayName, duration) =>
        `Yêu cầu hạn chế **${displayName}** trong **${duration}** đang chờ xác nhận.`,
      MEMBER_FIELD: 'Thành viên',
      DURATION_FIELD: 'Thời gian',
      REASON_FIELD: 'Lý do'
    },
    CANCELLED: {
      title: 'LỆNH ĐÃ ĐƯỢC HỦY',
      description: displayName =>
        `Lệnh hạn chế **${displayName}** đã được hủy. Không có thao tác nào được thực hiện.`
    },
    SUCCESS: {
      title: 'ĐÃ TIMEOUT',
      description: (displayName, duration) =>
        `**${displayName}** đã bị hạn chế trong **${duration}**. Lệnh đã được thực hiện thành công.`,
      MEMBER_FIELD: 'Thành viên',
      DURATION_FIELD: 'Thời gian',
      REASON_FIELD: 'Lý do',
      EXPIRES_FIELD: 'Hết hạn'
    },
    EXECUTION_ERROR: {
      title: 'KHÔNG THỂ THỰC HIỆN HÀNH ĐỘNG',
      description: displayName =>
        `Không thể hạn chế **${displayName}**. Đã xảy ra lỗi khi thực hiện. Vui lòng thử lại sau.`
    },
    TIMEOUT: {
      title: 'THỜI GIAN XÁC NHẬN ĐÃ HẾT',
      description: 'Bạn đã không phản hồi trong 30 giây. Lệnh đã bị hủy tự động.'
    },
    DM_MESSAGE: {
      title: guildName => `BẠN ĐÃ BỊ HẠN CHẾ TẠI ${guildName.toUpperCase()}`,
      description: (guildName, duration) =>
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
      title: 'XÁC NHẬN GỠ HẠN CHẾ',
      description: userMention =>
        `**${userMention}** sẽ được gỡ hạn chế và có thể gửi tin nhắn, phản ứng và tham gia kênh thoại trở lại.`,
      MEMBER_FIELD: 'Thành viên',
      REMAINING_TIME_FIELD: 'Thời gian còn lại',
      REASON_FIELD: 'Lý do gỡ'
    },
    CANCELLED: {
      title: 'ĐÃ HỦY',
      description: userMention => `Đã hủy lệnh gỡ hạn chế **${userMention}**.`
    },
    SUCCESS: {
      title: 'ĐÃ GỠ HẠN CHẾ',
      description: userMention => `**${userMention}** đã được gỡ hạn chế thành công.`,
      MEMBER_FIELD: 'Thành viên',
      TIMED_OUT_DURATION_FIELD: 'Thời gian đã hạn chế',
      REASON_FIELD: 'Lý do gỡ'
    },
    EXECUTION_ERROR: {
      title: 'LỖI',
      description: (userMention, errorMessage) =>
        `Không thể gỡ hạn chế **${userMention}**. Vui lòng thử lại sau.\n\n**Chi tiết lỗi:** ${errorMessage}`
    },
    TIMEOUT: {
      title: 'HẾT THỜI GIAN',
      description: 'Bạn đã không phản hồi trong 30 giây. Lệnh đã bị hủy.'
    }
  },

  // Ban list command - Format: INFO
  BANLIST: {
    EMPTY: {
      title: 'DANH SÁCH ĐANG ĐƯỢC HIỂN THỊ',
      description: 'Máy chủ này chưa có ai bị cấm. Danh sách hiện tại trống.'
    },
    LIST: {
      title: 'DANH SÁCH ĐANG ĐƯỢC HIỂN THỊ',
      description: count =>
        `Có **${count}** thành viên bị cấm trong máy chủ. Danh sách được hiển thị bên dưới.`,
      USER_FIELD: 'Người dùng',
      REASON_FIELD: 'Lý do',
      DATE_FIELD: 'Ngày cấm'
    }
  },

  // Unban command
  UNBAN: {
    SUCCESS: {
      title: 'ĐÃ BỎ CẤM',
      description: userTag =>
        `**${userTag}** đã được bỏ cấm thành công. Thành viên có thể tham gia lại máy chủ.`,
      USER_FIELD: 'Người dùng',
      ID_FIELD: 'ID',
      REASON_FIELD: 'Lý do'
    },
    NOT_BANNED: {
      title: 'KHÔNG THỂ XỬ LÝ ĐỐI TƯỢNG',
      description: userTag => `**${userTag}** không có trong danh sách cấm. Vui lòng kiểm tra lại.`
    },
    EXECUTION_ERROR: {
      title: 'KHÔNG THỂ THỰC HIỆN HÀNH ĐỘNG',
      description: userTag =>
        `Không thể bỏ cấm **${userTag}**. Đã xảy ra lỗi khi thực hiện. Vui lòng thử lại sau.`
    }
  },

  // System errors - Format: KHÔNG THỂ + [verb]
  SYSTEM: {
    ERROR: {
      title: 'KHÔNG THỂ XỬ LÝ YÊU CẦU',
      description:
        'Đã xảy ra lỗi không mong muốn khi xử lý lệnh. Vui lòng thử lại sau hoặc liên hệ Quản trị viên để được hỗ trợ.'
    }
  },

  // Timeout list command - Format: INFO
  TIMEOUTLIST: {
    EMPTY: {
      title: 'DANH SÁCH ĐANG ĐƯỢC HIỂN THỊ',
      description: 'Hiện tại không có thành viên nào đang bị hạn chế. Danh sách trống.'
    },
    LIST: {
      title: 'DANH SÁCH ĐANG ĐƯỢC HIỂN THỊ',
      description: count =>
        `Có **${count}** thành viên đang bị hạn chế. Danh sách được hiển thị bên dưới.`,
      USER_FIELD: 'Người dùng',
      REASON_FIELD: 'Lý do',
      EXPIRES_FIELD: 'Hết hạn'
    },
    NOT_FOUND: {
      title: 'KHÔNG THỂ TÌM THẤY THÀNH VIÊN',
      description: 'Không tìm thấy thành viên bị hạn chế. Vui lòng kiểm tra lại.'
    },
    INVALID_SYNTAX: {
      title: 'KHÔNG THỂ XỬ LÝ LỆNH',
      description: command => `Cú pháp lệnh không đúng. Vui lòng sử dụng: \`${command}\``
    }
  },

  // Button labels
  LOCK: {
    SUCCESS: {
      title: 'ĐÃ KHÓA KÊNH',
      description: channelMention => `Kênh ${channelMention} đã được khóa thành công.`,
      REASON_FIELD: 'Lý do khóa'
    },
    EXECUTION_ERROR: {
      title: 'LỖI',
      description: 'Không thể khóa kênh. Vui lòng thử lại sau.'
    }
  },

  UNLOCK: {
    SUCCESS: {
      title: 'ĐÃ MỞ KHÓA KÊNH',
      description: channelMention => `Kênh ${channelMention} đã được mở khóa thành công.`,
      REASON_FIELD: 'Lý do mở khóa'
    },
    EXECUTION_ERROR: {
      title: 'LỖI',
      description: 'Không thể mở khóa kênh. Vui lòng thử lại sau.'
    }
  },

  BUTTONS: {
    CONFIRM: 'Xác nhận',
    CANCEL: 'Hủy'
  }
};
