/**
 * voiceunlock - Unlock TempVoice Command
 * Unlocks the temp voice channel (public again)
 */

import { createErrorEmbed, createSuccessEmbed } from '../../../utils/createEmbed.js';
import { TV_MESSAGES as MESSAGES } from '../utils/messages.js';
import { tempVoiceRepository } from '../repositories/index.js';
import { validationService, permissionService } from '../services/index.js';
import { logger } from '../../../utils/logger.js';

export default {
  name: 'voiceunlock',
  description: 'Mở khóa kênh thoại tạm của bạn (công khai lại)',

  async execute(message) {
    try {
      // Validation: Check if member is in voice channel
      const voiceValidation = validationService.validateInVoiceChannel(message.member);
      if (!voiceValidation.success) {
        const embed = createErrorEmbed({
          title: MESSAGES.ERRORS.NOT_IN_VOICE.title,
          description: MESSAGES.ERRORS.NOT_IN_VOICE.description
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
          title: MESSAGES.ERRORS.NOT_OWNER.title,
          description: MESSAGES.ERRORS.NOT_OWNER.description
        });
        return message.reply({ embeds: [embed] });
      }

      const tempVoice = ownerValidation.data;

      // Update unlock state
      tempVoice.isLocked = false;
      await tempVoiceRepository.update(tempVoice);

      // Apply unlock permissions
      await permissionService.applyUnlockState(channel);

      // Success response
      const successEmbed = createSuccessEmbed({
        title: MESSAGES.SUCCESS.UNLOCKED.title,
        description: MESSAGES.SUCCESS.UNLOCKED.description
      });
      await message.reply({ embeds: [successEmbed] });

      // Log
      logger.info(`Channel unlocked: ${channel.id} by ${message.author.tag}`, {
        module: 'VoiceUnlockCommand',
        function: 'execute',
        user: message.author.id,
        channel: channel.id
      });
    } catch (error) {
      logger.error('[voiceunlock] Unexpected error', error, {
        module: 'VoiceUnlockCommand',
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
