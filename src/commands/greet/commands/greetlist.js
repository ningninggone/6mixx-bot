import { hasAdministratorPermission } from '../../../utils/checkPermissions.js';
import {
  createErrorEmbed,
  createWarningEmbed,
  createInfoEmbed
} from '../../../utils/createEmbed.js';
import { greetService } from '../services/index.js';
import { GREET_MESSAGES } from '../utils/messages.js';
import { formatGreetConfig } from '../utils/helpers.js';
import { logger } from '../../../utils/logger.js';

export default {
  name: 'greetlist',
  aliases: ['gsl'],
  description: 'Hiển thị cấu hình hiện tại của hệ thống greet',

  async execute(message) {
    try {
      // Validation: Check Manage Channels permission
      if (!hasAdministratorPermission(message.member)) {
        return message.reply({
          embeds: [
            createErrorEmbed({
              title: GREET_MESSAGES.PERMISSIONS.NO_PERMISSION.TITLE,
              description: GREET_MESSAGES.PERMISSIONS.NO_PERMISSION.DESCRIPTION('Quản Trị')
            })
          ]
        });
      }

      // Get greet configuration from service
      const result = await greetService.getGreetConfig(message.guild.id);

      if (!result.success) {
        const embed = createErrorEmbed(GREET_MESSAGES.ERRORS.SYSTEM);
        return message.reply({ embeds: [embed] });
      }

      const config = result.data;

      // Check if any configuration exists
      if (!config.hello?.channelId && !config.goodbye?.channelId) {
        const embed = createWarningEmbed(GREET_MESSAGES.WARNINGS.NO_CONFIGURATION);
        return message.reply({ embeds: [embed] });
      }

      // Format configuration
      const fields = formatGreetConfig(config);

      const embed = createInfoEmbed({
        title: GREET_MESSAGES.INFO.LIST_TITLE,
        description: 'Dưới đây là các cấu hình greet hiện tại của máy chủ.',
        fields,
        hasTimestamp: true
      });

      await message.reply({ embeds: [embed] });
    } catch (error) {
      logger.error('[GREETLIST] Command error', error, {
        module: 'GreetListCommand',
        function: 'execute',
        user: message.author?.id
      });
      const errorEmbed = createErrorEmbed(GREET_MESSAGES.ERRORS.SYSTEM);
      await message.reply({ embeds: [errorEmbed] });
    }
  }
};
