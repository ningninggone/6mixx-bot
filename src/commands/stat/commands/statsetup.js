/**
 * Stat Setup Command
 * Setup category for stat channels
 */

import { hasAdministratorPermission } from '../../../utils/checkPermissions.js';
import {
  createErrorEmbed,
  createSuccessEmbed,
  createWarningEmbed
} from '../../../utils/createEmbed.js';
import { logger } from '../../../utils/logger.js';
import { STAT_MESSAGES } from '../utils/messages.js';
import { validationService, channelService } from '../services/index.js';
import { guildRepository } from '../repositories/index.js';

export default {
  name: 'statsetup',
  aliases: [],
  description: 'Setup danh mục chứa các voice channel thống kê',

  async execute(message, args, client) {
    try {
      // Validation: Check Administrator permission
      if (!hasAdministratorPermission(message.member)) {
        return message.reply({
          embeds: [
            createErrorEmbed({
              title: STAT_MESSAGES.PERMISSIONS.NO_PERMISSION.TITLE,
              description: STAT_MESSAGES.PERMISSIONS.NO_PERMISSION.DESCRIPTION('Quản trị viên')
            })
          ]
        });
      }

      // Validation 1: Check arguments
      if (args.length < 1) {
        const embed = createWarningEmbed({
          ...STAT_MESSAGES.WARNINGS.MISSING_ARGS_SETUP,
          fields: [
            {
              name: 'Cách dùng',
              value: '`.statsetup <category_id>`',
              inline: false
            },
            {
              name: 'Ví dụ',
              value: '`.statsetup 1234567890`',
              inline: true
            }
          ]
        });
        return message.reply({ embeds: [embed] });
      }

      const categoryId = args[0];

      // Validation 2: Validate category exists and is correct type
      const categoryResult = await validationService.validateCategory(client, categoryId);
      if (!categoryResult.success) {
        const embed = createErrorEmbed({
          title: STAT_MESSAGES.ERRORS.NOT_FOUND_CATEGORY.title,
          description: STAT_MESSAGES.ERRORS.NOT_FOUND_CATEGORY.description(categoryId)
        });
        return message.reply({ embeds: [embed] });
      }

      const category = categoryResult.data;

      // Validation 3: Check bot has ManageChannels permission
      if (!validationService.validateBotPermissions(category, client)) {
        const embed = createErrorEmbed(STAT_MESSAGES.ERRORS.MISSING_PERMISSIONS_CHANNEL);
        return message.reply({ embeds: [embed] });
      }

      const guildId = message.guild.id;

      // Delete all old stat channels and config
      const configResult = await guildRepository.getStatConfig(guildId);
      const oldConfig = configResult.data;
      const deletedChannels = await channelService.deleteOldChannels(client, oldConfig);

      // Clear all config and save new categoryId
      await guildRepository.saveStatConfig(guildId, {
        categoryId,
        memberStatChannelId: null,
        roleStats: []
      });

      // Success message
      const fields = [
        {
          name: 'Danh mục thống kê',
          value: `<#${categoryId}>`,
          inline: true
        }
      ];

      if (deletedChannels.length > 0) {
        fields.push({
          name: 'Đã xóa',
          value: `${deletedChannels.length} kênh stat cũ`,
          inline: true
        });
      }

      const successEmbed = createSuccessEmbed({
        ...STAT_MESSAGES.SUCCESS.SETUP_COMPLETE,
        fields
      });

      await message.reply({ embeds: [successEmbed] });
    } catch (error) {
      logger.error('❌ [statsetup] Error', error, {
        module: 'StatSetupCommand',
        function: 'execute',
        user: message.author?.id
      });
      const errorEmbed = createErrorEmbed(STAT_MESSAGES.ERRORS.SYSTEM_ERROR);
      await message.reply({ embeds: [errorEmbed] });
    }
  }
};
