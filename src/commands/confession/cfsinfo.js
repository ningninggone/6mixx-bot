import { hasAdministratorPermission } from '../../utils/checkPermissions.js';
import {
  createErrorEmbed,
  createWarningEmbed,
} from '../../utils/createEmbed.js';
import { getConfessionById } from './utils/confessionHelpers.js';
import { createConfessionEmbed } from './utils/createConfessionEmbed.js';
import { createInfoButtons } from './utils/buttonFactories.js';

export default {
  name: 'cfsinfo',
  aliases: ['cfs'],
  description: 'Xem chi tiết confession và quản lý',

  async execute(message, args) {
    try {
      // Kiểm tra quyền Admin
      if (!hasAdministratorPermission(message.member)) {
        const embed = createErrorEmbed({
          title: 'Không đủ quyền!',
          description: 'Chỉ Admin mới có thể xem chi tiết confession.',
        });
        return message.reply({ embeds: [embed] });
      }

      // Validation: Kiểm tra arguments
      if (args.length < 1) {
        const embed = createWarningEmbed({
          title: 'Thiếu thông tin!',
          description: 'Cách dùng: `.cfsinfo <confession_id>`',
          fields: [
            {
              name: 'Ví dụ',
              value: '`.cfsinfo 1`',
              inline: true,
            },
          ],
        });
        return message.reply({ embeds: [embed] });
      }

      const confessionId = parseInt(args[0], 10);
      if (isNaN(confessionId) || confessionId < 1) {
        const embed = createWarningEmbed({
          title: 'ID không hợp lệ!',
          description: 'Confession ID phải là số nguyên dương.',
          fields: [
            {
              name: 'Ví dụ',
              value: '`.cfsinfo 1`',
              inline: true,
            },
          ],
        });
        return message.reply({ embeds: [embed] });
      }

      // Query confession từ DB
      const confession = await getConfessionById(
        message.guild.id,
        confessionId,
        null,
        false
      );

      if (!confession) {
        const embed = createErrorEmbed({
          title: 'Confession không tồn tại!',
          description: `Không tìm thấy Confession #${confessionId} trong server này.`,
        });
        return message.reply({ embeds: [embed] });
      }

      // Tạo embed với thông tin confession
      const embed = createConfessionEmbed(confession, true);

      // Tạo buttons động theo status
      const buttonsRow = createInfoButtons(confession.status, confessionId);

      // Gửi reply với embed và buttons
      await message.reply({
        embeds: [embed],
        components: buttonsRow ? [buttonsRow] : [],
      });
    } catch (error) {
      console.error('❌ Lỗi lệnh cfsinfo:', error);
      const embed = createErrorEmbed({
        title: 'Có lỗi xảy ra!',
        description: 'Không thể xem thông tin confession. Vui lòng thử lại.',
      });
      await message.reply({ embeds: [embed] });
    }
  },
};
