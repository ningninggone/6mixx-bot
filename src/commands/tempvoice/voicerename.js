import {
  createErrorEmbed,
  createSuccessEmbed,
  createWarningEmbed,
} from '../../utils/createEmbed.js';
import { TV_MESSAGES } from '../../messages/tempvoice.js';
import { TEMPVOICE_CONFIG } from '../../config/tempvoice.js';
import { assertOwnerOrThrow } from './utils/helpers.js';

export default {
  name: 'voicerename',
  description: 'Đổi tên kênh thoại tạm do bạn sở hữu',

  async execute(message, args) {
    try {
      const channel = message.member?.voice?.channel;
      if (!channel) {
        const embed = createErrorEmbed(TV_MESSAGES.ERRORS.NOT_IN_VOICE);
        return message.reply({ embeds: [embed] });
      }

      let newName = (args || []).join(' ').trim();
      if (!newName) {
        const embed = createWarningEmbed(TV_MESSAGES.WARNINGS.MISSING_ARGS);
        return message.reply({ embeds: [embed] });
      }
      if (newName.length > TEMPVOICE_CONFIG.MAX_NAME_LENGTH) {
        newName = newName.slice(0, TEMPVOICE_CONFIG.MAX_NAME_LENGTH);
      }

      // Guard: must be owner
      const tv = await assertOwnerOrThrow(
        message.guild.id,
        message.member,
        channel.id
      ).catch(() => null);
      if (!tv) {
        const embed = createErrorEmbed(TV_MESSAGES.ERRORS.NOT_OWNER);
        return message.reply({ embeds: [embed] });
      }

      await channel.setName(newName).catch(() => {});
      tv.name = newName;
      await tv.save();

      const success = createSuccessEmbed({
        ...TV_MESSAGES.SUCCESS.RENAMED,
        fields: [{ name: 'Tên mới', value: `\`${newName}\``, inline: false }],
      });
      await message.reply({ embeds: [success] });
    } catch (error) {
      console.error('❌ Lỗi lệnh voicerename:', error);
      const embed = createErrorEmbed(TV_MESSAGES.ERRORS.LOAD_FAILED);
      await message.reply({ embeds: [embed] });
    }
  },
};
