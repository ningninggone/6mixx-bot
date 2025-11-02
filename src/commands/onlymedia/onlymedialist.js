import { hasAdministratorPermission } from '../../utils/checkPermissions.js';
import {
  createErrorEmbed,
  createWarningEmbed,
  createInfoEmbed,
} from '../../utils/createEmbed.js';
import { Guild } from '../../database/models/Guild.js';
import { MESSAGES } from '../../messages/onlymedia.js';
import { formatChannelList } from './utils/onlyMediaHelpers.js';

export default {
  name: 'onlymedialist',
  aliases: ['oml', 'omlist'],
  description: 'Danh sách các kênh đang áp dụng chỉ được nhắn kèm ảnh/video',

  async execute(message) {
    try {
      // Kiểm tra quyền Admin
      if (!hasAdministratorPermission(message.member)) {
        const embed = createErrorEmbed(MESSAGES.ERRORS.INSUFFICIENT_PERMISSION);
        return message.reply({ embeds: [embed] });
      }

      // Query Guild để lấy danh sách channels
      const guild = await Guild.findOne(
        { guildId: message.guild.id },
        'onlyMediaConfig'
      ).lean();

      const channelIds = guild?.onlyMediaConfig?.channelIds || [];

      if (channelIds.length === 0) {
        const embed = createWarningEmbed(MESSAGES.WARNINGS.NO_CHANNELS);
        return message.reply({ embeds: [embed] });
      }

      // Build embed
      const embed = createInfoEmbed({
        title: MESSAGES.INFO.LIST_TITLE,
        description: formatChannelList(channelIds),
        hasTimestamp: true,
      });

      await message.reply({ embeds: [embed] });
    } catch (error) {
      console.error('❌ Lỗi lệnh onlymedialist:', error);
      const errorEmbed = createErrorEmbed(MESSAGES.ERRORS.CANNOT_LOAD_LIST);
      await message.reply({ embeds: [errorEmbed] });
    }
  },
};

