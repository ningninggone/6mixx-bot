import { createErrorEmbed, createInfoEmbed } from '../../utils/createEmbed.js';
import { TV_MESSAGES } from '../../messages/tempvoice.js';
import { assertOwnerOrThrow } from './utils/helpers.js';

export default {
  name: 'voiceinfo',
  description: 'Hiển thị thông tin kênh thoại tạm hiện tại của bạn',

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

      const fields = [
        { name: 'Tên phòng', value: tv.name || channel.name, inline: true },
        { name: 'Giới hạn', value: String(tv.userLimit ?? 0), inline: true },
        { name: 'Trạng thái', value: tv.isLocked ? 'Đã khóa' : 'Công khai', inline: true },
        {
          name: 'Người được phép vào',
          value: (tv.trustedUserIds || []).map(id => `<@${id}>`).join(', ') || 'Không có',
          inline: false
        },
        {
          name: 'Vai trò được phép vào',
          value: (tv.trustedRoleIds || []).map(id => `<@&${id}>`).join(', ') || 'Không có',
          inline: false
        }
      ];

      const embed = createInfoEmbed({
        title: TV_MESSAGES.INFO.HELP_TITLE,
        fields
      });
      await message.reply({ embeds: [embed] });
    } catch (error) {
      console.error('❌ Lỗi lệnh voiceinfo:', error);
      const embed = createErrorEmbed(TV_MESSAGES.ERRORS.LOAD_FAILED);
      await message.reply({ embeds: [embed] });
    }
  }
};
