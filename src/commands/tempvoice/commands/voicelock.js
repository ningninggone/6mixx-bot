/**
 * voicelock - Lock TempVoice Command
 * Locks the temp voice channel (only owner and trusted can join)
 */

import { createErrorEmbed, createSuccessEmbed } from '../../../utils/createEmbed.js';
import { TEMPVOICE_MESSAGES as MESSAGES } from '../utils/messages.js';
import { tempVoiceRepository } from '../repositories/index.js';
import { validationService, permissionService } from '../services/index.js';

export default {
  name: 'voicelock',
  description: 'Khóa kênh thoại tạm của bạn (chỉ owner và trusted được vào)',

  async execute(message) {
    try {
      // Validation: Check if member is in voice channel
      const voiceValidation = validationService.validateInVoiceChannel(message.member);
      if (!voiceValidation.success) {
        const embed = createErrorEmbed(MESSAGES.ERRORS.NOT_IN_VOICE);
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
        const embed = createErrorEmbed(MESSAGES.ERRORS.NOT_OWNER);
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
      const successEmbed = createSuccessEmbed(MESSAGES.SUCCESS.LOCKED);
      await message.reply({ embeds: [successEmbed] });

      // Log
      console.log(`🔒 [voicelock] Channel locked: ${channel.id} by ${message.author.tag}`);
    } catch (error) {
      console.error('❌ [voicelock] Unexpected error:', error);
      const embed = createErrorEmbed(MESSAGES.ERRORS.LOAD_FAILED);
      await message.reply({ embeds: [embed] }).catch(() => {});
    }
  }
};

