import { createErrorEmbed, createSuccessEmbed } from '../../utils/createEmbed.js';
import { TV_MESSAGES } from '../../messages/tempvoice.js';
import { assertOwnerOrThrow } from './utils/helpers.js';
import { applyLockState } from './utils/permissions.js';

export default {
  name: 'voicelock',
  description: 'Khóa kênh thoại tạm của bạn (chỉ owner và trusted được vào)',

  async execute(message) {
    try {
      const channel = message.member?.voice?.channel;
      if (!channel) {
        const embed = createErrorEmbed(TV_MESSAGES.ERRORS.NOT_IN_VOICE);
        return message.reply({ embeds: [embed] });
      }

      const tv = await assertOwnerOrThrow(message.guild.id, message.member, channel.id).catch(
        () => null
      );
      if (!tv) {
        const embed = createErrorEmbed(TV_MESSAGES.ERRORS.NOT_OWNER);
        return message.reply({ embeds: [embed] });
      }

      tv.isLocked = true;
      await tv.save();
      await applyLockState(channel, tv.ownerId, tv.trustedUserIds, tv.trustedRoleIds);

      const success = createSuccessEmbed(TV_MESSAGES.SUCCESS.LOCKED);
      await message.reply({ embeds: [success] });
    } catch (error) {
      console.error('❌ Lỗi lệnh voicelock:', error);
      const embed = createErrorEmbed(TV_MESSAGES.ERRORS.LOAD_FAILED);
      await message.reply({ embeds: [embed] });
    }
  }
};
