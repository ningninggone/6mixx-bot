// Message Log - Centralized messages for edit/delete logging

export const MESSAGE_LOG_MESSAGES = {
  ERRORS: {
    INSUFFICIENT_PERMISSION_SETUP: {
      title: 'KHÔNG THỂ THỰC HIỆN LỆNH',
      description:
        'Bạn không có quyền thực hiện lệnh này. Vui lòng liên hệ Quản trị viên để được hỗ trợ.',
    },
    INVALID_CHANNEL_TYPE: {
      title: 'LOẠI KÊNH KHÔNG HỢP LỆ',
      description:
        'Kênh phải là kênh văn bản hoặc kênh thông báo. Vui lòng chọn đúng kênh và thử lại.',
    },
    NOT_FOUND_CHANNEL: {
      title: 'KHÔNG TÌM THẤY KÊNH',
      description: (channelId) =>
        `Không tìm thấy kênh với ID: \`${channelId}\`. Vui lòng kiểm tra lại và đảm bảo bot có quyền truy cập.`,
    },
    NOT_CONFIGURED: {
      title: 'HỆ THỐNG CHƯA ĐƯỢC THIẾT LẬP',
      description:
        'Kênh log tin nhắn chưa được cấu hình. Vui lòng dùng lệnh `.logmessages <#kênh>` để thiết lập.',
    },
    SYSTEM_ERROR: {
      title: 'KHÔNG THỂ XỬ LÝ YÊU CẦU',
      description:
        'Đã xảy ra lỗi không mong muốn. Vui lòng thử lại sau hoặc liên hệ Quản trị viên.',
    },
  },

  SUCCESS: {
    CONFIGURED: {
      title: 'ĐÃ THIẾT LẬP KÊNH LOG',
      description: (channelMention) =>
        `Đã thiết lập kênh log tin nhắn: ${channelMention}. Hệ thống sẽ ghi lại các tin nhắn bị chỉnh sửa và xóa (trừ bot).`,
    },
    CONFIGURED_MUTE: {
      title: 'ĐÃ THIẾT LẬP KÊNH LOG',
      description: (channelMention) =>
        `Đã thiết lập kênh log mute/moderation: ${channelMention}. Hệ thống sẽ ghi lại timeout, untimeout, kick, ban, unban.`,
    },
  },

  INFO: {
    DELETE_TITLE: 'TIN NHẮN ĐÃ BỊ XÓA',
    EDIT_TITLE: 'TIN NHẮN ĐÃ ĐƯỢC CHỈNH SỬA',
    AUTHOR_FIELD: 'Người dùng',
    CHANNEL_FIELD: 'Kênh',
    MESSAGE_LINK_FIELD: 'Liên kết tin nhắn',
    BEFORE_FIELD: 'Trước khi chỉnh sửa',
    AFTER_FIELD: 'Sau khi chỉnh sửa',
    CONTENT_FIELD: 'Nội dung tin nhắn',
    ATTACHMENTS_FIELD: 'Tệp đính kèm',
    ID_FIELD: 'ID',
  },
};
