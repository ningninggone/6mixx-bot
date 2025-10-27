import { isMessagesManager } from '../../utils/checkPermissions.js';

export default {
  name: 'clear',
  description: 'Xóa tin nhắn trong kênh hiện tại',

  async execute(message, args) {
    try {
      if (!isMessagesManager(message))
        return message.reply('Bạn không có quyền sử dụng lệnh này!');

      const amount = parseInt(args[0]);
      if (isNaN(amount) || amount < 1 || amount > 300)
        return message.reply('Số lượng phải nằm trong khoảng **1–300**.');

      // Xóa tin nhắn lệnh trước
      await message.delete().catch(() => {});

      const users = message.mentions.users;
      const hasTag = users?.size > 0;

      // Cache user IDs để tránh lookup lặp lại
      const targetUserIds = hasTag ? new Set(users.keys()) : null;

      let deletedCount = 0;
      let lastId = null;
      let emptyFetchCount = 0;

      while (deletedCount < amount) {
        // Tối ưu fetchLimit: tăng multiplier khi có filter
        const fetchLimit = hasTag
          ? Math.min(100, Math.max(10, (amount - deletedCount) * 3))
          : Math.min(100, amount - deletedCount);

        const options = { limit: fetchLimit };
        if (lastId) options.before = lastId;

        const fetched = await message.channel.messages.fetch(options);
        if (fetched.size === 0) break;

        // Filter nhanh hơn với Set lookup
        let filtered;
        if (hasTag) {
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

        if (filtered.length === 0) {
          lastId = fetched.last().id;
          emptyFetchCount++;

          // Sau 3 lần fetch không có kết quả, dừng lại
          if (emptyFetchCount >= 3) break;

          await new Promise((r) => setTimeout(r, 500));
          continue;
        }

        // Reset counter khi tìm thấy messages
        emptyFetchCount = 0;

        const deleted = await message.channel.bulkDelete(filtered, true);
        deletedCount += deleted.size;

        lastId = fetched.last().id;

        // Dừng nếu không xóa được (tin nhắn quá cũ)
        if (deleted.size === 0) break;

        // Giảm delay nếu xóa được nhiều
        const delay = deleted.size >= 10 ? 500 : 1000;
        await new Promise((r) => setTimeout(r, delay));
      }

      // Tối ưu string concatenation
      let resultMessage = `Đã xóa **${deletedCount}** tin nhắn`;
      if (hasTag) {
        resultMessage += ` từ ${Array.from(users.values())
          .map((u) => u.tag)
          .join(', ')}`;
      }

      const infoMessage = await message.channel.send(resultMessage);
      setTimeout(() => infoMessage.delete().catch(() => {}), 3000);
    } catch (error) {
      console.error('Lỗi lệnh xóa tin nhắn:', error);
      await message.reply('❌ Có lỗi xảy ra khi xóa tin nhắn!');
    }
  },
};
