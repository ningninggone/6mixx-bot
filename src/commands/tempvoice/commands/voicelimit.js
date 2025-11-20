/**
 * voicelimit - Set User Limit Command
 * Sets user limit for temp voice channel
 */

import {
  createErrorEmbed,
  createSuccessEmbed,
  createWarningEmbed
} from '../../../utils/createEmbed.js';
import { TV_MESSAGES as MESSAGES } from '../utils/messages.js';
import { tempVoiceRepository } from '../repositories/index.js';
import { validationService, channelService } from '../services/index.js';
import { logger } from '../../../utils/logger.js';

export default {
  name: 'voicelimit',
  description: 'Đặt giới hạn người tham gia cho kênh thoại tạm do bạn sở hữu',

  async execute(message, args) {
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

      // Validation: Parse and validate limit
      const raw = args?.[0];
      const limit = raw !== undefined ? parseInt(raw, 10) : NaN;

      const limitValidation = validationService.validateUserLimit(limit);
      if (!limitValidation.success) {
        const embed = createWarningEmbed({
          title: MESSAGES.WARNINGS.INVALID_LIMIT.TITLE,
          description: MESSAGES.WARNINGS.INVALID_LIMIT.DESCRIPTION
        });
        return message.reply({ embeds: [embed] });
      }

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

      // Update user limit in Discord
      await channelService.setUserLimit(channel, limit);

      // Update limit in database - ensure we don't set NaN
      // Validation already passed, but double-check to be safe
      const dbLimit = isNaN(limit) ? null : limit === 0 ? null : limit;
      tempVoice.userLimit = dbLimit;
      await tempVoiceRepository.update(tempVoice);

      // Success response
      const successEmbed = createSuccessEmbed({
        ...MESSAGES.SUCCESS.LIMIT_SET,
        fields: [
          {
            name: 'Giới hạn mới',
            value: limit === 0 ? 'Không giới hạn' : `\`${limit}\` người`,
            inline: false
          }
        ]
      });
      await message.reply({ embeds: [successEmbed] });

      // Log
      logger.info(`User limit set to ${limit} for ${channel.id} by ${message.author.tag}`, {
        module: 'VoiceLimitCommand',
        function: 'execute',
        user: message.author.id,
        channel: channel.id
      });
    } catch (error) {
      logger.error('[voicelimit] Unexpected error', error, {
        module: 'VoiceLimitCommand',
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
