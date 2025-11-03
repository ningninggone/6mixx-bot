import {
  createErrorEmbed,
  createSuccessEmbed,
} from '../../utils/createEmbed.js';
import { TV_MESSAGES } from '../../messages/tempvoice.js';
import { assertOwnerOrThrow } from './utils/helpers.js';
import { applyUnlockState } from './utils/permissions.js';

export default {
  name: 'voicereset',
  description:
    'Reset temp voice về mặc định (tên = tên bạn, công khai, xóa trust)',

  async execute(message) {
    try {
      const channel = message.member?.voice?.channel;
      if (!channel) {
        const embed = createErrorEmbed(TV_MESSAGES.ERRORS.NOT_IN_VOICE);
        return message.reply({ embeds: [embed] });
      }

      const tv = await assertOwnerOrThrow(
        message.guild.id,
        message.member,
        channel.id
      ).catch(() => null);
      if (!tv) {
        const embed = createErrorEmbed(TV_MESSAGES.ERRORS.NOT_OWNER);
        return message.reply({ embeds: [embed] });
      }

      const defaultName =
        message.member.displayName || message.member.user.username;
      await channel.setName(defaultName).catch(() => {});
      await channel.setUserLimit(0).catch(() => {});
      await applyUnlockState(channel);

      tv.name = defaultName;
      tv.userLimit = null;
      tv.isLocked = false;
      tv.trustedUserIds = [];
      tv.trustedRoleIds = [];
      await tv.save();

      const success = createSuccessEmbed(TV_MESSAGES.SUCCESS.RESET_DONE);
      await message.reply({ embeds: [success] });
    } catch (error) {
      console.error('❌ Lỗi lệnh voicereset:', error);
      const embed = createErrorEmbed(TV_MESSAGES.ERRORS.LOAD_FAILED);
      await message.reply({ embeds: [embed] });
    }
  },
};
