export const GREET_MESSAGES = {
  ERRORS: {
    PERMISSION: {
      title: 'KHÔNG THỂ THỰC HIỆN LỆNH',
      description:
        'Bạn không có quyền thực hiện lệnh này. Vui lòng liên hệ Quản trị viên.',
    },
    INVALID_CHANNEL: {
      title: 'KHÔNG THỂ THIẾT LẬP',
      description:
        'Kênh không hợp lệ. Vui lòng chọn kênh văn bản/announcement và thử lại.',
    },
    NOT_FOUND_CHANNEL: (id) => ({
      title: 'KHÔNG TÌM THẤY KÊNH',
      description: `Không tìm thấy kênh với ID: \`${id}\`.`,
    }),
    SYSTEM: {
      title: 'KHÔNG THỂ XỬ LÝ YÊU CẦU',
      description:
        'Đã xảy ra lỗi không mong muốn. Vui lòng thử lại sau hoặc liên hệ Quản trị viên.',
    },
  },
  SUCCESS: {
    HELLO_SET: (mention) => ({
      title: 'ĐÃ THIẾT LẬP KÊNH CHÀO MỪNG',
      description: `Kênh chào mừng: ${mention}.`,
    }),
    GOODBYE_SET: (mention) => ({
      title: 'ĐÃ THIẾT LẬP KÊNH TẠM BIỆT',
      description: `Kênh tạm biệt: ${mention}.`,
    }),
  },
  TEMPLATES: {
    HELLO: (userId) => `<@${userId}> vừa hạ cánh thành công.`,
    GOODBYE: (userId) => `<@${userId}> vừa rời khỏi máy chủ`,
  },
};


