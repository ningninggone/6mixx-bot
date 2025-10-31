// General Commands Messages Constants
// All embed titles and descriptions for consistent messaging across general commands

export const GENERAL_MESSAGES = {
  // System errors (common across commands)
  SYSTEM: {
    ERROR: {
      TITLE: 'LỖI HỆ THỐNG!',
      DESCRIPTION:
        'Đã xảy ra lỗi không mong muốn khi xử lý lệnh.\n\nVui lòng thử lại hoặc liên hệ **Quản trị viên** để được hỗ trợ.',
    },
  },

  // Avatar command
  AVATAR: {
    TITLE: (userTag) => `AVATAR CỦA ${userTag.toUpperCase()}`,
  },

  // Kiss command
  KISS: {
    TEXT: {
      SELF: (authorId) =>
        `<@${authorId}> đã tự trao cho chính mình một nụ hôn!`,
      TARGET: (authorId, targetId) =>
        `<@${authorId}> đã trao một nụ hôn nồng cháy cho <@${targetId}>!`,
    },
  },

  // Airkiss command
  AIRKISS: {
    TEXT: {
      SELF: (authorId) =>
        `<@${authorId}> đã gửi một nụ hôn gió cho chính mình!`,
      TARGET: (authorId, targetId) =>
        `<@${authorId}> đã gửi một nụ hôn gió nhẹ nhàng tới <@${targetId}>!`,
    },
  },
};
