/**
 * voicelock - Lock TempVoice Command
 * Locks the temp voice channel (only owner and trusted can join)
 */

import { createErrorEmbed, createSuccessEmbed } from '../../../utils/createEmbed.js';
import { TV_MESSAGES as MESSAGES } from '../utils/messages.js';
import { tempVoiceRepository } from '../repositories/index.js';
import { validationService, permissionService } from '../services/index.js';
import { logger } from '../../../utils/logger.js';

export default {
  name: 'voicelock',
  description: 'Khóa kênh thoại tạm của bạn (chỉ owner và trusted được vào)',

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

      // Update lock state
      tempVoice.isLocked = true;
      await tempVoiceRepository.update(tempVoice);

      // Apply lock permissions
      await permissionService.applyLockState(
        channel,
        tempVoice.ownerId,
        tempVoice.trustedUserIds,
        tempVoice.trustedRoleIds
      );

      // Success response
      const successEmbed = createSuccessEmbed({
        title: MESSAGES.SUCCESS.LOCKED.TITLE,
        description: MESSAGES.SUCCESS.LOCKED.DESCRIPTION
      });
      await message.reply({ embeds: [successEmbed] });

      // Log
      logger.info(`Channel locked: ${channel.id} by ${message.author.tag}`, {
        module: 'VoiceLockCommand',
        function: 'execute',
        user: message.author.id,
        channel: channel.id
      });
    } catch (error) {
      logger.error('[voicelock] Unexpected error', error, {
        module: 'VoiceLockCommand',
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

