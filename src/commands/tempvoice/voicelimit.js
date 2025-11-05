import {
  createErrorEmbed,
  createSuccessEmbed,
  createWarningEmbed
} from '../../utils/createEmbed.js';
import { TV_MESSAGES } from '../../messages/tempvoice.js';
import { TEMPVOICE_CONFIG } from '../../config/tempvoice.js';
import { assertOwnerOrThrow } from './utils/helpers.js';

export default {
  name: 'voicelimit',
  description: 'Đặt giới hạn người tham gia cho kênh thoại tạm do bạn sở hữu',

  async execute(message, args) {
    try {
      const channel = message.member?.voice?.channel;
      if (!channel) {
        const embed = createErrorEmbed(TV_MESSAGES.ERRORS.NOT_IN_VOICE);
        return message.reply({ embeds: [embed] });
      }

      const raw = args?.[0];
      const n = raw !== undefined ? parseInt(raw, 10) : NaN;
      if (
        !Number.isInteger(n) ||
        n < TEMPVOICE_CONFIG.MIN_LIMIT ||
        n > TEMPVOICE_CONFIG.MAX_LIMIT
      ) {
        const embed = createWarningEmbed(TV_MESSAGES.WARNINGS.INVALID_LIMIT);
        return message.reply({ embeds: [embed] });
      }

      const tv = await assertOwnerOrThrow(message.guild.id, message.member, channel.id).catch(
        () => null
      );
      if (!tv) {
        const embed = createErrorEmbed(TV_MESSAGES.ERRORS.NOT_OWNER);
        return message.reply({ embeds: [embed] });
      }

      await channel.setUserLimit(n).catch(() => {});
      tv.userLimit = n === 0 ? null : n;
      await tv.save();

      const success = createSuccessEmbed({
        ...TV_MESSAGES.SUCCESS.LIMIT_SET,
        fields: [
          {
            name: 'Giới hạn mới',
            value: n === 0 ? 'Không giới hạn' : `\`${n}\` người`,
            inline: false
          }
        ]
      });
      await message.reply({ embeds: [success] });
    } catch (error) {
      console.error('❌ Lỗi lệnh voicelimit:', error);
      const embed = createErrorEmbed(TV_MESSAGES.ERRORS.LOAD_FAILED);
      await message.reply({ embeds: [embed] });
    }
  }
};
