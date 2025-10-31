/**
 * Embed messages constants cho confession system
 */

export const CONFESSION_MESSAGES = {
  GUIDE_EMBED: {
    title: '📝 Hướng dẫn gửi confession',
    description:
      'Chọn 1 trong 2 nút dưới để gửi confession.\n\nBot sẽ gửi tin nhắn riêng để thông báo khi confession của bạn được duyệt.',
    fields: [
      {
        name: '👤 Gửi hiện tên',
        value:
          '• Hiển thị tên của bạn khi confession được duyệt.\n• Nội dung sẽ được duyệt và đăng công khai.',
        inline: false,
      },
      {
        name: '🔒 Gửi ẩn danh',
        value:
          '• Không hiển thị tên của bạn.\n• Nội dung sẽ được duyệt và đăng công khai.',
        inline: false,
      },
    ],
    footer: {
      text: 'Lưu ý: Tất cả confession đều cần được duyệt trước khi hiển thị.',
    },
  },
};

