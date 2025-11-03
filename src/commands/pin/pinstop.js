import { hasAdministratorPermission } from '../../utils/checkPermissions.js';
import {
  createErrorEmbed,
  createSuccessEmbed,
} from '../../utils/createEmbed.js';
import { PIN_MESSAGES } from '../../messages/pin.js';
import { getPinEntry, setPinActive } from './utils/getPinConfig.js';
import { PIN_CONFIG } from '../../config/pin.js';

export default {
  name: 'pinstop',
  description: 'Tạm dừng cập nhật ghim tự động cho kênh hiện tại',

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
      const channelId = message.channel.id;

      const entry = await getPinEntry(guildId, channelId);
      if (!entry) {
        const embed = createErrorEmbed(PIN_MESSAGES.ERRORS.NOT_FOUND);
        await message.reply({ embeds: [embed] });
        return;
      }

      await setPinActive(guildId, channelId, false);
      const success = createSuccessEmbed(PIN_MESSAGES.SUCCESS.STOPPED);
      const reply = await message.reply({ embeds: [success] });
      setTimeout(() => {
        reply.delete().catch(() => {});
        message.delete().catch(() => {});
      }, PIN_CONFIG.COMMAND_FEEDBACK_DELETE_MS);
    } catch (error) {
      console.error('❌ Lỗi lệnh pinstop:', error);
      const embed = createErrorEmbed({
        title: 'LỖI',
        description: 'Không thể tạm dừng ghim. Vui lòng thử lại.',
      });
      await message.reply({ embeds: [embed] });
    }
  },
};
