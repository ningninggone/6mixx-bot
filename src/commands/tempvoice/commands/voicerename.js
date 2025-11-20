/**
 * voicerename - Rename TempVoice Command
 * Renames the temp voice channel
 */

import {
  createErrorEmbed,
  createSuccessEmbed,
  createWarningEmbed
} from '../../../utils/createEmbed.js';
import { TV_MESSAGES as MESSAGES } from '../utils/messages.js';
import { sanitizeChannelName } from '../utils/helpers.js';
import { tempVoiceRepository } from '../repositories/index.js';
import { validationService, channelService } from '../services/index.js';
import { logger } from '../../../utils/logger.js';

export default {
  name: 'voicerename',
  aliases: ['voicename'],
  description: 'Đổi tên kênh thoại tạm do bạn sở hữu',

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

      // Validation: Check arguments
      const rawName = (args || []).join(' ').trim();
      if (!rawName) {
        const embed = createWarningEmbed({
          title: MESSAGES.WARNINGS.MISSING_ARGS.TITLE,
          description: MESSAGES.WARNINGS.MISSING_ARGS.DESCRIPTION
        });
        return message.reply({ embeds: [embed] });
      }

      // Sanitize name
      const newName = sanitizeChannelName(rawName);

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

      // Update channel name in Discord
      await channelService.setChannelName(channel, newName);

      // Update name in database
      tempVoice.name = newName;
      await tempVoiceRepository.update(tempVoice);

      // Success response
      const successEmbed = createSuccessEmbed({
        ...MESSAGES.SUCCESS.RENAMED,
        fields: [{ name: 'Tên mới', value: `\`${newName}\``, inline: false }]
      });
      await message.reply({ embeds: [successEmbed] });

      // Log
      logger.info(`Channel renamed to "${newName}" by ${message.author.tag}`, {
        module: 'VoiceRenameCommand',
        function: 'execute',
        user: message.author.id,
        channel: channel.id
      });
    } catch (error) {
      logger.error('[voicerename] Unexpected error', error, {
        module: 'VoiceRenameCommand',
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
