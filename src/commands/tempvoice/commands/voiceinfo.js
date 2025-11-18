/**
 * voiceinfo - Show TempVoice Info Command
 * Displays information about the temp voice channel
 */

import { createErrorEmbed, createInfoEmbed } from '../../../utils/createEmbed.js';
import { TV_MESSAGES as MESSAGES } from '../utils/messages.js';
import { formatTrustedList } from '../utils/helpers.js';
import { validationService } from '../services/index.js';
import { logger } from '../../../utils/logger.js';

export default {
  name: 'voiceinfo',
  description: 'Hiển thị thông tin kênh thoại tạm hiện tại của bạn',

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

      // Format trusted lists
      const trusted = formatTrustedList(tempVoice.trustedUserIds, tempVoice.trustedRoleIds);

      // Create info embed
      const fields = [
        { name: 'Tên phòng', value: tempVoice.name || channel.name, inline: true },
        {
          name: 'Giới hạn',
          value: tempVoice.userLimit ? String(tempVoice.userLimit) : '0 (Không giới hạn)',
          inline: true
        },
        { name: 'Trạng thái', value: tempVoice.isLocked ? 'Đã khóa' : 'Công khai', inline: true },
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
      const embed = createErrorEmbed(MESSAGES.ERRORS.LOAD_FAILED);
      await message.reply({ embeds: [embed] }).catch(() => {});
    }
  }
};

