/**
 * voiceinfo - Show TempVoice Info Command
 * Displays information about the temp voice channel
 */

import { createErrorEmbed, createInfoEmbed } from '../../../utils/createEmbed.js';
import { TV_MESSAGES as MESSAGES } from '../utils/messages.js';
import { formatTrustedList } from '../utils/helpers.js';
import { validationService } from '../services/index.js';
import { tempVoiceRepository } from '../repositories/index.js';
import { hasAdministratorPermission } from '../../../utils/checkPermissions.js';
import { logger } from '../../../utils/logger.js';

export default {
  name: 'voiceinfo',
  description: 'Hiển thị thông tin kênh thoại tạm hiện tại của bạn',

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

      // Check if member is admin
      const isAdmin = hasAdministratorPermission(message.member);

      let tempVoice;
      if (isAdmin) {
        // Admin can view info of any temp voice channel
        const result = await tempVoiceRepository.findByChannelId(channel.id);
        if (!result.success || !result.data) {
          const embed = createErrorEmbed({
            title: MESSAGES.ERRORS.NOT_OWNER.TITLE,
            description: MESSAGES.ERRORS.NOT_OWNER.DESCRIPTION
          });
          return message.reply({ embeds: [embed] });
        }
        tempVoice = result.data;
      } else {
        // Non-admin: must be owner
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
        tempVoice = ownerValidation.data;
      }

      // Format trusted lists
      const trusted = formatTrustedList(tempVoice.trustedUserIds, tempVoice.trustedRoleIds);

      // Create info embed
      const fields = [
        { name: 'Tên phòng', value: tempVoice.name || channel.name, inline: true },
        { name: 'Trạng thái', value: tempVoice.isLocked ? 'Đã khóa' : 'Công khai', inline: true },
        {
          name: 'Giới hạn',
          value: tempVoice.userLimit ? String(tempVoice.userLimit) : '0 (Không giới hạn)',
          inline: false
        },
        {
          name: 'Người được phép vào',
          value: trusted.users,
          inline: false
        },
        {
          name: 'Vai trò được phép vào',
          value: trusted.roles,
          inline: false
        }
      ];

      const embed = createInfoEmbed({
        title: MESSAGES.INFO.HELP_TITLE,
        fields
      });

      await message.reply({ embeds: [embed] });

      // Log
      logger.info(`Info displayed for ${channel.id} by ${message.author.tag}`, {
        module: 'VoiceInfoCommand',
        function: 'execute',
        user: message.author.id,
        channel: channel.id
      });
    } catch (error) {
      logger.error('[voiceinfo] Unexpected error', error, {
        module: 'VoiceInfoCommand',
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
