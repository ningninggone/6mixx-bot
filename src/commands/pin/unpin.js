import { hasAdministratorPermission } from '../../utils/checkPermissions.js';
import {
  createErrorEmbed,
  createSuccessEmbed,
} from '../../utils/createEmbed.js';
import { PIN_MESSAGES } from '../../messages/pin.js';
import { getPinEntry, removePinEntry } from './utils/getPinConfig.js';
import { PIN_CONFIG } from '../../config/pin.js';

export default {
  name: 'unpin',
  description: 'Xóa ghim tự động của kênh hiện tại',

  async execute(message, args, client) {
    try {
      if (!hasAdministratorPermission(message.member)) {
        const embed = createErrorEmbed(
          PIN_MESSAGES.ERRORS.INSUFFICIENT_PERMISSION
        );
        await message.reply({ embeds: [embed] });
        return;
      }

      // Kiểm tra quyền bot trong kênh hiện tại
      const botPerms = message.channel.permissionsFor(client.user);
      if (!botPerms?.has(['ManageMessages', 'SendMessages', 'ViewChannel'])) {
        const embed = createErrorEmbed(PIN_MESSAGES.ERRORS.MISSING_PERMISSIONS);
        await message.reply({ embeds: [embed] });
        return;
      }

      const guildId = message.guild.id;
      const channelId = message.channel.id;

      const entry = await getPinEntry(guildId, channelId);
      if (!entry) {
        const embed = createErrorEmbed(PIN_MESSAGES.ERRORS.NOT_FOUND);
        await message.reply({ embeds: [embed] });
        return;
      }

      // Thử xóa tin nhắn ghim hiện tại
      if (entry.lastMessageId) {
        await message.channel.messages
          .delete(entry.lastMessageId)
          .catch(() => {});
      }

      await removePinEntry(guildId, channelId);

      const success = createSuccessEmbed(PIN_MESSAGES.SUCCESS.UNPINNED);
      const reply = await message.reply({ embeds: [success] });
      setTimeout(() => {
        reply.delete().catch(() => {});
        message.delete().catch(() => {});
      }, PIN_CONFIG.COMMAND_FEEDBACK_DELETE_MS);
    } catch (error) {
      console.error('❌ Lỗi lệnh unpin:', error);
      const embed = createErrorEmbed({
        title: 'LỖI',
        description: 'Không thể xóa ghim. Vui lòng thử lại.',
      });
      await message.reply({ embeds: [embed] });
    }
  },
};
