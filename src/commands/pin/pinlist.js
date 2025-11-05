import { hasAdministratorPermission } from '../../utils/checkPermissions.js';
import { createErrorEmbed, createInfoEmbed } from '../../utils/createEmbed.js';
import { PIN_MESSAGES } from '../../messages/pin.js';
import { getPinConfig } from './utils/getPinConfig.js';
import { PIN_CONFIG } from '../../config/pin.js';

export default {
  name: 'pinlist',
  description: 'Hiển thị danh sách ghim tự động trong server',

  async execute(message) {
    try {
      if (!hasAdministratorPermission(message.member)) {
        const embed = createErrorEmbed(PIN_MESSAGES.ERRORS.INSUFFICIENT_PERMISSION);
        return message.reply({ embeds: [embed] });
      }

      const guildId = message.guild.id;
      const config = await getPinConfig(guildId);
      const channels = config?.channels || [];

      if (channels.length === 0) {
        const embed = createInfoEmbed({
          title: PIN_MESSAGES.INFO.LIST_TITLE,
          description: 'Chưa có ghim nào.'
        });
        return message.reply({ embeds: [embed] });
      }

      const fields = channels.map(c => {
        const preview = (c.content || '').slice(0, PIN_CONFIG.LIST_PREVIEW_LENGTH);
        const status = c.isActive
          ? PIN_MESSAGES.INFO.STATUS_RUNNING
          : PIN_MESSAGES.INFO.STATUS_STOPPED;
        return {
          name: `<#${c.channelId}> • ${status}`,
          value: `\`\`\`\n${preview}\n\`\`\``,
          inline: false
        };
      });

      const embed = createInfoEmbed({ title: PIN_MESSAGES.INFO.LIST_TITLE, fields });
      await message.reply({ embeds: [embed] });
    } catch (error) {
      console.error('❌ Lỗi lệnh pinlist:', error);
      const embed = createErrorEmbed(PIN_MESSAGES.ERRORS.LOAD_FAILED);
      await message.reply({ embeds: [embed] });
    }
  }
};
