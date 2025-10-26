import { isMessagesManager } from '../../utils/checkPermissions.js';

export default {
  name: 'clear',
  description: 'Xóa tin nhắn trong kênh hiện tại',

  async execute(message, args) {
    try {
      if (!isMessagesManager(message)) {
        return message.reply('Bạn không có quyền sử dụng lệnh này!');
      }

      const amount = parseInt(args[0]);
      if (isNaN(amount) || amount < 1 || amount > 100) {
        return message.reply('Số lượng phải nằm trong khoảng **1–100**.');
      }

      const users = message.mentions.users;
      const hasTag = users.size > 0;

      const fetched = await message.channel.messages.fetch({ limit: 100 });

      let messagesToDelete;

      if (hasTag) {
        const filtered = fetched.filter((msg) => users.has(msg.author.id));

        messagesToDelete = Array.from(filtered.values()).slice(0, amount);
      } else {
        messagesToDelete = Array.from(fetched.values()).slice(0, amount);
      }

      if (messagesToDelete.length === 0) {
        return message.reply('Không tìm thấy tin nhắn phù hợp để xóa.');
      }

      await message.channel.bulkDelete(messagesToDelete, true);

      const reply = await message.channel.send(
        `✅ Đã xóa **${messagesToDelete.length}** tin nhắn ${
          hasTag ? `của ${users.map((u) => u.tag).join(', ')}` : ''
        }.`
      );

      // Tự xóa message thông báo
      setTimeout(() => reply.delete().catch(() => {}), 3000);
    } catch (error) {
      console.error('[ClearCommandError]:', error);
      await message.reply('❌ Có lỗi xảy ra khi xóa tin nhắn!');
    }
  },
};
