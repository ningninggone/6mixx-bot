import { hasManageMessagesPermission } from '../../utils/checkPermissions.js';
import { ADMIN_CONFIG } from './utils/config.js';
import {
  createErrorEmbed,
  createWarningEmbed,
  createSuccessEmbed
} from '../../utils/createEmbed.js';
import { MESSAGES } from './utils/messages.js';
import { logger } from '../../utils/logger.js';

export default {
  name: 'clear',
  aliases: [],
  description: 'Xóa tin nhắn trong kênh hiện tại',

  async execute(message, args) {
    try {
      // Kiểm tra quyền Manage Messages
      if (!hasManageMessagesPermission(message.member)) {
        return message.reply({
          embeds: [
            createErrorEmbed({
              title: MESSAGES.PERMISSIONS.NO_PERMISSION.TITLE,
              description: MESSAGES.PERMISSIONS.NO_PERMISSION.DESCRIPTION('Quản Lý Tin Nhắn')
            })
          ]
        });
      }

      // Validate số lượng tin nhắn
      const amount = parseInt(args[0]);
      if (isNaN(amount) || amount < 1 || amount > 300) {
        const warningEmbed = createWarningEmbed({
          title: MESSAGES.VALIDATION.INVALID_AMOUNT.TITLE,
          description: MESSAGES.VALIDATION.INVALID_AMOUNT.DESCRIPTION
        });
        return message.reply({ embeds: [warningEmbed] });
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
          filtered = Array.from(fetched.values()).slice(0, amount - deletedCount);
        }

        if (filtered.length === 0) {
          lastId = fetched.last().id;
          emptyFetchCount++;
          if (emptyFetchCount >= 3) break;
          await new Promise(r => setTimeout(r, 500));
          continue;
        }

        emptyFetchCount = 0;

        const deleted = await message.channel.bulkDelete(filtered, true);
        deletedCount += deleted.size;
        lastId = fetched.last().id;
        if (deleted.size === 0) break;

        const delay = deleted.size >= 10 ? 500 : 1000;
        await new Promise(r => setTimeout(r, delay));
      }

      // Tạo embed kết quả
      const baseDescription = MESSAGES.CLEAR.SUCCESS.DESCRIPTION(deletedCount);
      const fields = [];

      if (hasUserFilter) {
        const userMentions = Array.from(users.values())
          .map(u => `<@${u.id}>`)
          .join(', ');
        fields.push({
          name: MESSAGES.CLEAR.SUCCESS.USER_FIELD,
          value: userMentions,
          inline: false
        });
      }

      const resultEmbed = createSuccessEmbed({
        title: MESSAGES.CLEAR.SUCCESS.TITLE,
        description: baseDescription,
        fields: fields
      });

      const infoMessage = await message.channel.send({ embeds: [resultEmbed] });
      setTimeout(() => infoMessage.delete().catch(() => {}), ADMIN_CONFIG.CLEAR_INFO_MESSAGE_DELAY);
    } catch (error) {
      logger.error('Lỗi lệnh clear', error, {
        module: 'ClearCommand',
        function: 'execute',
        user: message.author?.id
      });
      await message.reply({
        embeds: [
          createErrorEmbed({
            title: MESSAGES.SYSTEM.ERROR.TITLE,
            description: MESSAGES.SYSTEM.ERROR.DESCRIPTION
          })
        ]
      });
    }
  }
};
