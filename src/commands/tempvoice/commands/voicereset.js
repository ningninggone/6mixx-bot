/**
 * voicereset - Reset TempVoice Command
 * Resets temp voice to default settings
 */

import { createErrorEmbed, createSuccessEmbed } from '../../../utils/createEmbed.js';
import { TV_MESSAGES as MESSAGES } from '../utils/messages.js';
import { getDefaultChannelName } from '../utils/helpers.js';
import { tempVoiceRepository } from '../repositories/index.js';
import { validationService, channelService, permissionService } from '../services/index.js';
import { logger } from '../../../utils/logger.js';

export default {
  name: 'voicereset',
  description: 'Reset temp voice về mặc định (tên = tên bạn, công khai, xóa trust)',

  async execute(message) {
    try {
      // Validation: Check if member is in voice channel
      const voiceValidation = validationService.validateInVoiceChannel(message.member);
      if (!voiceValidation.success) {
        const embed = createErrorEmbed({
          title: MESSAGES.ERRORS.NOT_IN_VOICE.TITLE,
          description: MESSAGES.ERRORS.NOT_IN_VOICE.DESCRIPTION
        });
        return message.reply({ embeds: [embed] });
      }

      const channel = voiceValidation.data;

      // Validation: Check if member is owner
      const ownerValidation = await validationService.validateIsOwner(
        message.guild.id,
        message.member,
        channel.id
      );
      if (!ownerValidation.success) {
        const embed = createErrorEmbed({
          title: MESSAGES.ERRORS.NOT_OWNER.TITLE,
          description: MESSAGES.ERRORS.NOT_OWNER.DESCRIPTION
        });
        return message.reply({ embeds: [embed] });
      }

      const tempVoice = ownerValidation.data;

      // Get default name
      const defaultName = getDefaultChannelName(message.member);

      // Reset channel settings in Discord
      await channelService.setChannelName(channel, defaultName);
      await channelService.setUserLimit(channel, 0);
      await permissionService.applyUnlockState(channel);

      // Reset database record
      tempVoice.name = defaultName;
      tempVoice.userLimit = null;
      tempVoice.isLocked = false;
      tempVoice.trustedUserIds = [];
      tempVoice.trustedRoleIds = [];
      await tempVoiceRepository.update(tempVoice);

      // Success response
      const successEmbed = createSuccessEmbed({
        title: MESSAGES.SUCCESS.RESET_DONE.TITLE,
        description: MESSAGES.SUCCESS.RESET_DONE.DESCRIPTION
      });
      await message.reply({ embeds: [successEmbed] });

      // Log
      logger.info(`Channel reset to default for ${channel.id} by ${message.author.tag}`, {
        module: 'VoiceResetCommand',
        function: 'execute',
        user: message.author.id,
        channel: channel.id
      });
    } catch (error) {
      logger.error('[voicereset] Unexpected error', error, {
        module: 'VoiceResetCommand',
        function: 'execute',
        user: message.author?.id
      });
      const embed = createErrorEmbed({
        title: MESSAGES.ERRORS.LOAD_FAILED.TITLE,
        description: MESSAGES.ERRORS.LOAD_FAILED.DESCRIPTION
      });
      await message.reply({ embeds: [embed] }).catch(() => {});
    }
  }
};

