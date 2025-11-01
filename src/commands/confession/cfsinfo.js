import { hasAdministratorPermission } from '../../utils/checkPermissions.js';
import {
  createErrorEmbed,
  createWarningEmbed,
} from '../../utils/createEmbed.js';
import { getConfessionById } from './utils/confessionHelpers.js';
import { createConfessionEmbed } from './utils/createConfessionEmbed.js';
import { createInfoButtons } from './utils/buttonFactories.js';
import { MESSAGES } from '../../messages/confession.js';

export default {
  name: 'cfsinfo',
  aliases: ['cfs'],
  description: 'Xem chi tiết confession và quản lý',

  async execute(message, args) {
    try {
      // Kiểm tra quyền Admin
      if (!hasAdministratorPermission(message.member)) {
        const embed = createErrorEmbed(MESSAGES.ERRORS.INSUFFICIENT_PERMISSION_INFO);
        return message.reply({ embeds: [embed] });
      }

      // Validation: Kiểm tra arguments
      if (args.length < 1) {
        const embed = createWarningEmbed({
          ...MESSAGES.WARNINGS.MISSING_ARGS_INFO,
          fields: [
            MESSAGES.FIELDS.USAGE_INFO,
            MESSAGES.FIELDS.EXAMPLE_INFO,
          ],
        });
        return message.reply({ embeds: [embed] });
      }

      const confessionId = parseInt(args[0], 10);
      if (isNaN(confessionId) || confessionId < 1) {
        const embed = createWarningEmbed({
          ...MESSAGES.WARNINGS.INVALID_ID,
          fields: [MESSAGES.FIELDS.EXAMPLE_INFO],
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
          title: MESSAGES.ERRORS.NOT_FOUND_INFO.title,
          description: MESSAGES.ERRORS.NOT_FOUND_INFO.description(confessionId),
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
      const embed = createErrorEmbed(MESSAGES.ERRORS.CANNOT_LOAD_INFO);
      await message.reply({ embeds: [embed] });
    }
  },
};
