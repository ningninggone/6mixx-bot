/**
 * voiceuntrust - Remove Trusted Command
 * Removes users/roles from trusted list
 */

import {
  createErrorEmbed,
  createSuccessEmbed,
  createWarningEmbed
} from '../../../utils/createEmbed.js';
import { TV_MESSAGES as MESSAGES } from '../utils/messages.js';
import { extractMentionedIds } from '../utils/helpers.js';
import { tempVoiceRepository } from '../repositories/index.js';
import { validationService, permissionService } from '../services/index.js';
import { logger } from '../../../utils/logger.js';

export default {
  name: 'voiceuntrust',
  description: 'Gỡ quyền tham gia của user/role đối với kênh thoại tạm của bạn',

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

      // Extract mentioned IDs
      const { roleIds, userIds } = extractMentionedIds(message);

      // Validation: Check if any mentions provided
      if (roleIds.length === 0 && userIds.length === 0) {
        const embed = createWarningEmbed({
          title: MESSAGES.WARNINGS.MISSING_ARGS.title,
          description: MESSAGES.WARNINGS.MISSING_ARGS.description
        });
        return message.reply({ embeds: [embed] });
      }

      // Update trusted lists in database
      const roleSet = new Set(tempVoice.trustedRoleIds || []);
      const userSet = new Set(tempVoice.trustedUserIds || []);

      for (const roleId of roleIds) roleSet.delete(roleId);
      for (const userId of userIds) userSet.delete(userId);

      tempVoice.trustedRoleIds = Array.from(roleSet);
      tempVoice.trustedUserIds = Array.from(userSet);
      await tempVoiceRepository.update(tempVoice);

      // Remove allow permissions
      await permissionService.removeTrusted(channel, [...roleIds, ...userIds]);

      // Success response
      const mentionList = [...roleIds.map(id => `<@&${id}>`), ...userIds.map(id => `<@${id}>`)];
      const successEmbed = createSuccessEmbed({
        ...MESSAGES.SUCCESS.TRUST_REMOVED,
        fields: [
          {
            name: 'Đã gỡ',
            value: mentionList.length ? mentionList.join(', ') : '—',
            inline: false
          }
        ]
      });
      await message.reply({ embeds: [successEmbed] });

      // Log
      logger.info(
        `Removed trusted: ${mentionList.length} entities for ${channel.id} by ${message.author.tag}`,
        {
          module: 'VoiceUntrustCommand',
          function: 'execute',
          user: message.author.id,
          channel: channel.id
        }
      );
    } catch (error) {
      logger.error('[voiceuntrust] Unexpected error', error, {
        module: 'VoiceUntrustCommand',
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
