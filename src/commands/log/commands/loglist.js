import { hasAdministratorPermission } from '../../../utils/checkPermissions.js';
import {
  createErrorEmbed,
  createWarningEmbed,
  createInfoEmbed
} from '../../../utils/createEmbed.js';
import { logService } from '../services/index.js';
import { LOG_MESSAGES } from '../utils/messages.js';
import { formatLogConfig } from '../utils/helpers.js';
import { logger } from '../../../utils/logger.js';

export default {
  name: 'loglist',
  aliases: ['logs'],
  description: 'Hiển thị cấu hình hiện tại của hệ thống log',

  async execute(message) {
    try {
      // Validation: Check Manage Channels permission
      if (!hasAdministratorPermission(message.member)) {
        return message.reply({
          embeds: [
            createErrorEmbed({
              title: LOG_MESSAGES.PERMISSIONS.NO_PERMISSION.TITLE,
              description: LOG_MESSAGES.PERMISSIONS.NO_PERMISSION.DESCRIPTION('Quản Trị')
            })
          ]
        });
      }

      // Get log configuration from service
      const result = await logService.getLogConfig(message.guild.id);

      if (!result.success) {
        const embed = createErrorEmbed(LOG_MESSAGES.ERRORS.SYSTEM_ERROR);
        return message.reply({ embeds: [embed] });
      }

      const config = result.data;

      // Check if any configuration exists
      if (!config.message && !config.moderation) {
        const embed = createWarningEmbed(LOG_MESSAGES.WARNINGS.NO_CONFIGURATION);
        return message.reply({ embeds: [embed] });
      }

      // Format configuration
      const fields = formatLogConfig(config);

      const embed = createInfoEmbed({
        title: LOG_MESSAGES.INFO.LIST_TITLE,
        description: 'Dưới đây là các cấu hình log hiện tại của máy chủ.',
        fields,
        hasTimestamp: true
      });

      await message.reply({ embeds: [embed] });
    } catch (error) {
      logger.error('[LOGLIST] Command error', error, {
        module: 'LogListCommand',
        function: 'execute',
        user: message.author?.id
      });
      const errorEmbed = createErrorEmbed(LOG_MESSAGES.ERRORS.SYSTEM_ERROR);
      await message.reply({ embeds: [errorEmbed] });
    }
  }
};
