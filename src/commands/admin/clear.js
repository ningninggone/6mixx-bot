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

      let deletedCount = 0;
      let lastId = null;

      const hasTag = users && users.size > 0;

      while (deletedCount < amount) {
        const options = { limit: Math.min(100, amount - deletedCount) };
        if (lastId) options.before = lastId;

        const fetched = await message.channel.messages.fetch(options);
        if (fetched.size === 0) break;

        const filtered = hasTag
          ? Array.from(fetched.values()).filter((msg) =>
              users.has(msg.author.id)
            )
          : Array.from(fetched.values());

        if (filtered.length === 0) break;

        const batch = filtered.slice(0, amount - deletedCount);
        const deleted = await message.channel.bulkDelete(batch, true);
        deletedCount += deleted.size;

        lastId = fetched.last().id;
        await new Promise((r) => setTimeout(r, 1000));
      }

      const userPart =
        hasTag && users.size > 0
          ? ` từ ${users.map((u) => u.tag).join(', ')}`
          : '';
      const infoMessage = await message.channel.send(
        `Đã xóa **${deletedCount}** tin nhắn${userPart}.`
      );

      setTimeout(() => infoMessage.delete().catch(() => {}), 1000);
    } catch (error) {
      console.error('Lỗi lệnh xóa tin nhắn:', error);
      await message.reply('❌ Có lỗi xảy ra khi xóa tin nhắn!');
    }
  },
};
