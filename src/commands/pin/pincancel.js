import { hasAdministratorPermission } from '../../utils/checkPermissions.js';
import {
  createErrorEmbed,
  createInfoEmbed,
  createSuccessEmbed,
} from '../../utils/createEmbed.js';
import { PIN_MESSAGES } from '../../messages/pin.js';
import { PIN_CONFIG } from '../../config/pin.js';
import { Guild } from '../../database/models/Guild.js';
import { invalidateGuildCache } from '../../utils/cacheManager.js';

export default {
  name: 'pincancel',
  aliases: ['pinclearall', 'pinresetall'],
  description: 'Xóa toàn bộ cấu hình ghim tự động trong máy chủ',

  async execute(message) {
    try {
      if (!hasAdministratorPermission(message.member)) {
        const embed = createErrorEmbed(
          PIN_MESSAGES.ERRORS.INSUFFICIENT_PERMISSION
        );
        await message.reply({ embeds: [embed] });
        return;
      }

      const guildId = message.guild.id;
      const guildDoc = await Guild.findOne({ guildId });
      const entries = guildDoc?.pinConfig?.channels || [];

      if (!entries.length) {
        const embed = createInfoEmbed(PIN_MESSAGES.WARNINGS.NO_PINS_TO_CLEAR);
        await message.reply({ embeds: [embed] });
        return;
      }

      // Cố gắng xóa các tin nhắn ghim hiện tại nếu còn tồn tại
      for (const entry of entries) {
        const channelId = entry.channelId;
        const lastMessageId = entry.lastMessageId;
        if (!channelId || !lastMessageId) continue;
        try {
          const channel = await message.client.channels
            .fetch(channelId)
            .catch(() => null);
          if (!channel || !channel.isTextBased()) continue;
          await channel.messages.delete(lastMessageId).catch(() => {});
        } catch {
          // ignore per-channel errors
        }
      }

      // Xóa toàn bộ cấu hình pin
      guildDoc.pinConfig = { channels: [] };
      await guildDoc.save();
      invalidateGuildCache(guildId);

      const success = createSuccessEmbed({
        ...PIN_MESSAGES.SUCCESS.CLEARED_ALL,
        fields: [
          {
            name: 'Số ghim đã xóa',
            value: String(entries.length),
            inline: true,
          },
        ],
      });
      const reply = await message.reply({ embeds: [success] });
      setTimeout(() => {
        reply.delete().catch(() => {});
        message.delete().catch(() => {});
      }, PIN_CONFIG.COMMAND_FEEDBACK_DELETE_MS);
    } catch (error) {
      console.error('❌ Lỗi lệnh pincancel:', error);
      const embed = createErrorEmbed({
        title: 'LỖI',
        description: 'Không thể xóa toàn bộ ghim. Vui lòng thử lại.',
      });
      await message.reply({ embeds: [embed] });
    }
  },
};
