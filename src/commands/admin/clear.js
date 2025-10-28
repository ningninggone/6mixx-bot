import { isMessagesManager } from '../../utils/checkPermissions.js';
import { ADMIN_CONFIG } from '../constants/config.js';

export default {
  name: 'clear',
  description: 'Xóa tin nhắn trong kênh hiện tại',

  async execute(message, args) {
    try {
      // Kiểm tra quyền Manage Messages
      if (!isMessagesManager(message)) {
        return message.reply('Bạn không có quyền sử dụng lệnh này!');
      }

      // Validate số lượng tin nhắn
      const amount = parseInt(args[0]);
      if (isNaN(amount) || amount < 1 || amount > 300) {
        return message.reply('Số lượng phải nằm trong khoảng 1-300.');
      }

      // Xóa tin nhắn lệnh trước
      await message.delete().catch(() => {});

      // Parse user mentions
      const users = message.mentions.users;
      const hasUserFilter = users?.size > 0;

      // Cache user IDs trong Set cho O(1) lookup
      const targetUserIds = hasUserFilter ? new Set(users.keys()) : null;

      let deletedCount = 0;
      let lastId = null;
      let emptyFetchCount = 0;

      // Loop để fetch và xóa messages
      while (deletedCount < amount) {
        // Tối ưu fetchLimit: tăng khi có filter
        const fetchLimit = hasUserFilter
          ? Math.min(100, Math.max(10, (amount - deletedCount) * 3))
          : Math.min(100, amount - deletedCount);

        const options = { limit: fetchLimit };
        if (lastId) options.before = lastId;

        // Fetch messages
        const fetched = await message.channel.messages.fetch(options);
        if (fetched.size === 0) break;

        // Filter messages theo user (nếu có)
        let filtered;
        if (hasUserFilter) {
          filtered = [];
          for (const msg of fetched.values()) {
            if (targetUserIds.has(msg.author.id)) {
              filtered.push(msg);
              if (filtered.length >= amount - deletedCount) break;
            }
          }
        } else {
          filtered = Array.from(fetched.values()).slice(
            0,
            amount - deletedCount
          );
        }

        // Nếu không tìm thấy messages phù hợp
        if (filtered.length === 0) {
          lastId = fetched.last().id;
          emptyFetchCount++;

          // Dừng sau 3 lần fetch rỗng
          if (emptyFetchCount >= 3) break;

          await new Promise((r) => setTimeout(r, 500));
          continue;
        }

        // Reset counter khi tìm thấy
        emptyFetchCount = 0;

        // Bulk delete messages
        const deleted = await message.channel.bulkDelete(filtered, true);
        deletedCount += deleted.size;

        lastId = fetched.last().id;

        // Dừng nếu không xóa được (messages quá cũ)
        if (deleted.size === 0) break;

        // Dynamic delay dựa trên số messages đã xóa
        const delay = deleted.size >= 10 ? 500 : 1000;
        await new Promise((r) => setTimeout(r, delay));
      }

      // Tạo message kết quả
      let resultMessage = `Đã xóa ${deletedCount} tin nhắn`;
      if (hasUserFilter) {
        const userTags = Array.from(users.values())
          .map((u) => u.tag)
          .join(', ');
        resultMessage += ` từ ${userTags}`;
      }

      // Gửi và tự động xóa
      const infoMessage = await message.channel.send(resultMessage);
      setTimeout(
        () => infoMessage.delete().catch(() => {}),
        ADMIN_CONFIG.CLEAR_INFO_MESSAGE_DELAY
      );
    } catch (error) {
      console.error('Lỗi lệnh clear:', error);
      await message.reply('Có lỗi xảy ra khi xóa tin nhắn!');
    }
  },
};
