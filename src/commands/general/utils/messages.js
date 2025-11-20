// General Commands Messages Constants
// All embed titles and descriptions for consistent messaging across general commands
// Format: Titles sentence case, Vietnamese only, following standardized patterns

export const MESSAGES = {
  // System errors - Format: KHÔNG THỂ + [verb]
  SYSTEM: {
    ERROR: {
      title: 'Không thể xử lý yêu cầu',
      description:
        'Đã xảy ra lỗi không mong muốn khi xử lý lệnh. Vui lòng thử lại sau hoặc liên hệ Quản trị viên để được hỗ trợ.'
    }
  },

  // Avatar command - Format: INFO
  AVATAR: {
    DISPLAYED: {
      title: 'Ảnh đại diện đang được hiển thị',
      description: userId => `Ảnh đại diện của <@${userId}> được hiển thị bên dưới.`
    }
  },

  // Kiss command - Format: SUCCESS
  KISS: {
    SUCCESS: {
      title: 'Đã gửi nụ hôn',
      DESCRIPTION_SELF: authorId => `<@${authorId}> đã tự trao cho chính mình một nụ hôn!`,
      DESCRIPTION_TARGET: (authorId, targetId) =>
        `<@${authorId}> đã trao một nụ hôn nồng cháy cho <@${targetId}>!`
    }
  },

  // Airkiss command - Format: SUCCESS
  AIRKISS: {
    SUCCESS: {
      title: 'Đã gửi nụ hôn gió',
      DESCRIPTION_SELF: authorId => `<@${authorId}> đã gửi một nụ hôn gió cho chính mình!`,
      DESCRIPTION_TARGET: (authorId, targetId) =>
        `<@${authorId}> đã gửi một nụ hôn gió nhẹ nhàng tới <@${targetId}>!`
    }
  },

  // Hug command - Format: SUCCESS
  HUG: {
    SUCCESS: {
      title: 'Đã gửi cái ôm',
      DESCRIPTION_SELF: authorId => `<@${authorId}> đã ôm lấy chính mình!`,
      DESCRIPTION_TARGET: (authorId, targetId) =>
        `<@${authorId}> đã ôm chặt <@${targetId}> trong vòng tay!`
    }
  },

  // Me command - Format: INFO
  ME: {
    DISPLAYED: {
      title: 'Thông tin người dùng',
      FIELD_USERNAME: 'Tên người dùng',
      FIELD_ID: 'ID',
      FIELD_ACCOUNT_CREATED: 'Tài khoản được tạo',
      FIELD_JOINED_SERVER: 'Tham gia máy chủpnp',
      FIELD_ROLES: 'Vai trò',
      FIELD_STATUS: 'Trạng thái'
    }
  },

  // Server command - Format: INFO (Admin only)
  SERVER: {
    DISPLAYED: {
      title: 'Thông tin máy chủ',
      FIELD_NAME: 'Tên máy chủ',
      FIELD_ID: 'ID',
      FIELD_OWNER: 'Chủ sở hữu',
      FIELD_CREATED: 'Ngày tạo',
      FIELD_MEMBERS: 'Thành viên',
      FIELD_CHANNELS: 'Kênh',
      FIELD_ROLES: 'Vai trò',
      FIELD_EMOJIS: 'Emoji',
      FIELD_STICKERS: 'Sticker',
      FIELD_BOOSTS: 'Boost'
    },
    PERMISSION_DENIED: {
      title: 'Không có quyền',
      description: 'Chỉ Quản trị viên mới có thể sử dụng lệnh này.'
    }
  },

  // Luat command - Format: INFO
  LUAT: {
    INVALID_NUMBER: {
      title: 'Số luật không hợp lệ',
      description: 'Vui lòng nhập số luật từ 1 đến 14.\nVí dụ: `.luat 1` hoặc `.luat all`'
    },
    NOT_FOUND: {
      title: 'Không tìm thấy luật',
      description: 'Không tìm thấy luật với số đã nhập.'
    }
  },

  // Help command - Format: INFO/ERROR
  HELP: {
    PERMISSION_DENIED: {
      title: 'Không có quyền',
      description: 'Chỉ Quản trị viên mới có thể sử dụng `.help all`.'
    },
    NO_COMMANDS: {
      title: 'Không có lệnh',
      description: 'Không tìm thấy lệnh help nào.'
    },
    DEFAULT: {
      title: 'Hướng dẫn sử dụng',
      description: 'Chọn một lệnh từ menu bên dưới để xem hướng dẫn chi tiết.'
    }
  }
};
