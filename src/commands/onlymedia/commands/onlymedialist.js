import { hasAdministratorPermission } from '../../../utils/checkPermissions.js';
import {
  createErrorEmbed,
  createWarningEmbed,
  createInfoEmbed
} from '../../../utils/createEmbed.js';
import { onlyMediaService } from '../services/index.js';
import { ONLYMEDIA_MESSAGES } from '../utils/messages.js';
import { formatChannelList } from '../utils/helpers.js';
import { logger } from '../../../utils/logger.js';

export default {
  name: 'onlymedialist',
  aliases: ['oms'],
  description: 'Danh sách các kênh đang áp dụng chỉ được nhắn kèm ảnh/video',

  async execute(message) {
    try {
      // Validation: Check Administrator permission
      if (!hasAdministratorPermission(message.member)) {
        return message.reply({
          embeds: [
            createErrorEmbed({
              title: ONLYMEDIA_MESSAGES.PERMISSIONS.NO_PERMISSION.TITLE,
              description: ONLYMEDIA_MESSAGES.PERMISSIONS.NO_PERMISSION.DESCRIPTION('Quản trị viên')
            })
          ]
        });
      }

      // Get channel list from service
      const result = await onlyMediaService.getChannelList(message.guild.id);

      if (!result.success) {
        const embed = createErrorEmbed(ONLYMEDIA_MESSAGES.ERRORS.CANNOT_LOAD_LIST);
        return message.reply({ embeds: [embed] });
      }

      const channelIds = result.data.channelIds;

      if (channelIds.length === 0) {
        const embed = createWarningEmbed(ONLYMEDIA_MESSAGES.WARNINGS.NO_CHANNELS);
        return message.reply({ embeds: [embed] });
      }

      // Build embed
      const embed = createInfoEmbed({
        title: ONLYMEDIA_MESSAGES.INFO.LIST_TITLE,
        description: formatChannelList(channelIds),
        hasTimestamp: true
      });

      await message.reply({ embeds: [embed] });
    } catch (error) {
      logger.error('[ONLYMEDIALIST] Command error', error, {
        module: 'OnlyMediaListCommand',
        function: 'execute',
        user: message.author?.id
      });
      const errorEmbed = createErrorEmbed(ONLYMEDIA_MESSAGES.ERRORS.CANNOT_LOAD_LIST);
      await message.reply({ embeds: [errorEmbed] });
    }
  }
};
