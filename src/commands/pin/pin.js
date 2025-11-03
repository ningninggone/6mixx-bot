import { hasAdministratorPermission } from '../../utils/checkPermissions.js';
import {
  createErrorEmbed,
  createSuccessEmbed,
  createWarningEmbed,
} from '../../utils/createEmbed.js';
import { PIN_MESSAGES } from '../../messages/pin.js';
import { PIN_CONFIG } from '../../config/pin.js';
import { upsertPinEntry, setLastMessageId } from './utils/getPinConfig.js';

export default {
  name: 'pin',
  description: 'Ghim tự động 1 tin nhắn cho kênh hiện tại',

  async execute(message, args, client) {
    try {
      // Quyền admin
      if (!hasAdministratorPermission(message.member)) {
        const embed = createErrorEmbed(
          PIN_MESSAGES.ERRORS.INSUFFICIENT_PERMISSION
        );
        await message.reply({ embeds: [embed] });
        return;
      }

      const content = args?.length ? args.join(' ').trim() : '';
      if (!content) {
        const embed = createWarningEmbed(PIN_MESSAGES.ERRORS.MISSING_CONTENT);
        await message.reply({ embeds: [embed] });
        return;
      }
      if (content.length > PIN_CONFIG.MAX_CONTENT_LENGTH) {
        const embed = createWarningEmbed(PIN_MESSAGES.ERRORS.CONTENT_TOO_LONG);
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

      const result = await upsertPinEntry(guildId, channelId, content, {
        isActive: true,
      });

      // Gửi tin nhắn pin ngay lập tức và lưu lại id
      const sent = await message.channel
        .send(`Tin nhắn được ghim:\n${content}`)
        .catch(() => null);
      if (sent?.id) {
        await setLastMessageId(guildId, channelId, sent.id);
      }

      const successEmbed = createSuccessEmbed(
        result.created
          ? PIN_MESSAGES.SUCCESS.PIN_SET
          : PIN_MESSAGES.SUCCESS.PIN_UPDATED
      );
      const reply = await message.reply({ embeds: [successEmbed] });
      setTimeout(() => {
        reply.delete().catch(() => {});
        message.delete().catch(() => {});
      }, PIN_CONFIG.COMMAND_FEEDBACK_DELETE_MS);
    } catch (error) {
      console.error('❌ Lỗi lệnh pin:', error);
      const embed = createErrorEmbed({
        title: 'LỖI',
        description: 'Không thể thiết lập ghim. Vui lòng thử lại.',
      });
      await message.reply({ embeds: [embed] });
    }
  },
};
