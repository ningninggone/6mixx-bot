/**
 * voicesetup - Setup TempVoice System Command
 * Sets up category and creates lobby channel
 */

import { hasAdministratorPermission } from '../../../utils/checkPermissions.js';
import {
  createErrorEmbed,
  createSuccessEmbed,
  createWarningEmbed
} from '../../../utils/createEmbed.js';
import { TV_MESSAGES as MESSAGES } from '../utils/messages.js';
import { guildRepository } from '../repositories/index.js';
import { validationService, channelService } from '../services/index.js';
import { logger } from '../../../utils/logger.js';

export default {
  name: 'voicesetup',
  description: 'Thiết lập danh mục chứa temp voice và tạo kênh "Ấn Để Tạo Phòng"',

  async execute(message, args, client) {
    try {
      // Validation: Check Administrator permission (SILENT FAIL - no error message)
      if (!hasAdministratorPermission(message.member)) {
        return;
      }

      // Validation: Check arguments
      if (args.length < 1) {
        const embed = createWarningEmbed({
          title: MESSAGES.WARNINGS.MISSING_ARGS.title,
          description: MESSAGES.WARNINGS.MISSING_ARGS.description
        });
        return message.reply({ embeds: [embed] });
      }

      const categoryId = args[0];

      // Validation: Fetch and validate category
      const fetchResult = await channelService.fetchChannel(client, categoryId);
      if (!fetchResult.success) {
        const embed = createErrorEmbed({
          title: MESSAGES.ERRORS.INVALID_CATEGORY.title,
          description: MESSAGES.ERRORS.INVALID_CATEGORY.description
        });
        return message.reply({ embeds: [embed] });
      }

      const category = fetchResult.data;
      const categoryValidation = validationService.validateCategory(category);
      if (!categoryValidation.success) {
        const embed = createErrorEmbed({
          title: MESSAGES.ERRORS.INVALID_CATEGORY.title,
          description: MESSAGES.ERRORS.INVALID_CATEGORY.description
        });
        return message.reply({ embeds: [embed] });
      }

      // Create lobby voice channel inside category
      const lobbyResult = await channelService.createLobbyChannel(message.guild, categoryId);
      if (!lobbyResult.success) {
        const embed = createErrorEmbed({
          title: MESSAGES.ERRORS.LOAD_FAILED.title,
          description: MESSAGES.ERRORS.LOAD_FAILED.description
        });
        return message.reply({ embeds: [embed] });
      }

      const lobby = lobbyResult.data;

      // Save config to database
      const saveResult = await guildRepository.setTempVoiceConfig(
        message.guild.id,
        lobby.id,
        categoryId
      );

      if (!saveResult.success) {
        // Try to delete lobby if save failed
        await channelService.deleteChannel(lobby);
        const embed = createErrorEmbed({
          title: MESSAGES.ERRORS.LOAD_FAILED.title,
          description: MESSAGES.ERRORS.LOAD_FAILED.description
        });
        return message.reply({ embeds: [embed] });
      }

      // Success response
      const successEmbed = createSuccessEmbed({
        ...MESSAGES.SUCCESS.SETUP_DONE,
        fields: [
          { name: 'Kênh tạo phòng', value: `<#${lobby.id}>`, inline: true },
          { name: 'Danh mục', value: `<#${categoryId}>`, inline: true }
        ]
      });

      await message.reply({ embeds: [successEmbed] });

      // Log
      logger.info(
        `Setup complete: lobby=${lobby.id}, category=${categoryId} in ${message.guild.name}`,
        {
          module: 'VoiceSetupCommand',
          function: 'execute',
          user: message.author.id
        }
      );
    } catch (error) {
      logger.error('[voicesetup] Unexpected error', error, {
        module: 'VoiceSetupCommand',
        function: 'execute',
        user: message.author?.id
      });
      const embed = createErrorEmbed({
        title: MESSAGES.ERRORS.LOAD_FAILED.title,
        description: MESSAGES.ERRORS.LOAD_FAILED.description
      });
      await message.reply({ embeds: [embed] }).catch(() => {});
    }
  }
};
