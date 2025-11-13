/**
 * voicereset - Reset TempVoice Command
 * Resets temp voice to default settings
 */

import { createErrorEmbed, createSuccessEmbed } from '../../../utils/createEmbed.js';
import { TEMPVOICE_MESSAGES as MESSAGES } from '../utils/messages.js';
import { getDefaultChannelName } from '../utils/helpers.js';
import { tempVoiceRepository } from '../repositories/index.js';
import { validationService, channelService, permissionService } from '../services/index.js';

export default {
  name: 'voicereset',
  description: 'Reset temp voice về mặc định (tên = tên bạn, công khai, xóa trust)',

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
      const successEmbed = createSuccessEmbed(MESSAGES.SUCCESS.RESET_DONE);
      await message.reply({ embeds: [successEmbed] });

      // Log
      console.log(`🔄 [voicereset] Channel reset to default for ${channel.id} by ${message.author.tag}`);
    } catch (error) {
      console.error('❌ [voicereset] Unexpected error:', error);
      const embed = createErrorEmbed(MESSAGES.ERRORS.LOAD_FAILED);
      await message.reply({ embeds: [embed] }).catch(() => {});
    }
  }
};

