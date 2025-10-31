import { hasManageMessagesPermission } from '../../utils/checkPermissions.js';
import { ADMIN_CONFIG } from '../constants/config.js';
import {
  createErrorEmbed,
  createWarningEmbed,
  createSuccessEmbed,
} from '../../utils/createEmbed.js';

export default {
  name: 'clear',
  description: 'Xóa tin nhắn trong kênh hiện tại',

  async execute(message, args) {
    try {
      // Kiểm tra quyền Manage Messages
      if (!hasManageMessagesPermission(message.member)) {
        const embed = createErrorEmbed(
          'Thiếu quyền',
          'Bạn cần quyền Quản lý tin nhắn để sử dụng lệnh này.'
        );
        return message.reply({ embeds: [embed] });
      }

      // Validate số lượng tin nhắn
      const amount = parseInt(args[0]);
      if (isNaN(amount) || amount < 1 || amount > 300) {
        const embed = createWarningEmbed(
          'Số lượng không hợp lệ',
          'Số lượng tin nhắn cần xóa phải nằm trong khoảng 1-300.',
          [
            {
              name: 'Ví dụ',
              value:
                '`.clear 50` - Xóa 50 tin nhắn\n`.clear 100 @user` - Xóa 100 tin nhắn của người dùng được tag',
              inline: false,
            },
          ]
        );
        return message.reply({ embeds: [embed] });
      }

      // Xóa tin nhắn lệnh trước
      await message.delete().catch(() => {});

      // Parse user mentions
      const users = message.mentions.users;
      const hasUserFilter = users?.size > 0;

      // Cache user IDs trong Set
      const targetUserIds = hasUserFilter ? new Set(users.keys()) : null;

      let deletedCount = 0;
      let lastId = null;
      let emptyFetchCount = 0;

      // Loop để fetch và xóa messages
      while (deletedCount < amount) {
        const fetchLimit = hasUserFilter
          ? Math.min(100, Math.max(10, (amount - deletedCount) * 3))
          : Math.min(100, amount - deletedCount);

        const options = { limit: fetchLimit };
        if (lastId) options.before = lastId;

        const fetched = await message.channel.messages.fetch(options);
        if (fetched.size === 0) break;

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

        if (filtered.length === 0) {
          lastId = fetched.last().id;
          emptyFetchCount++;
          if (emptyFetchCount >= 3) break;
          await new Promise((r) => setTimeout(r, 500));
          continue;
        }

        emptyFetchCount = 0;

        const deleted = await message.channel.bulkDelete(filtered, true);
        deletedCount += deleted.size;
        lastId = fetched.last().id;
        if (deleted.size === 0) break;

        const delay = deleted.size >= 10 ? 500 : 1000;
        await new Promise((r) => setTimeout(r, delay));
      }

      // Tạo embed kết quả
      const baseDescription = `Đã xóa **${deletedCount}** tin nhắn.`;
      const fields = [];

      if (hasUserFilter) {
        const userTags = Array.from(users.values())
          .map((u) => u.tag)
          .join(', ');
        fields.push({
          name: 'Người dùng',
          value: userTags,
          inline: false,
        });
      }

      const resultEmbed = createSuccessEmbed(
        'Xóa tin nhắn thành công',
        baseDescription,
        fields
      );

      const infoMessage = await message.channel.send({ embeds: [resultEmbed] });
      setTimeout(
        () => infoMessage.delete().catch(() => {}),
        ADMIN_CONFIG.CLEAR_INFO_MESSAGE_DELAY
      );
    } catch (error) {
      console.error('Lỗi lệnh clear:', error);
      const errorEmbed = createErrorEmbed(
        'Có lỗi xảy ra',
        'Không thể thực hiện lệnh. Vui lòng thử lại hoặc liên hệ quản trị viên.'
      );
      await message.reply({ embeds: [errorEmbed] });
    }
  },
};
