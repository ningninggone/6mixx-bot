import { EmbedBuilder } from 'discord.js';
import { hasAdministratorPermission } from '../../utils/checkPermissions.js';
import {
  createErrorEmbed,
  createWarningEmbed,
} from '../../utils/createEmbed.js';
import { Confession } from '../../database/models/Confession.js';
import { EMBED_COLORS } from '../constants/config.js';
import {
  VALIDATION,
  FILTERS,
} from './constants.js';
import {
  buildConfessionQuery,
  parsePageNumber,
  parseFilter,
  createConfessionListField,
} from './utils/confessionHelpers.js';
import {
  createNavigationButtons,
  createFilterButtons,
} from './utils/buttonFactories.js';

export default {
  name: 'cfslist',
  aliases: ['cfsl', 'cfsds'],
  description: 'Danh sách confessions với phân trang và filter',

  async execute(message, args) {
    try {
      // Kiểm tra quyền Admin
      if (!hasAdministratorPermission(message.member)) {
        const embed = createErrorEmbed({
          title: 'Không đủ quyền!',
          description: 'Chỉ Admin mới có thể xem danh sách confession.',
        });
        return message.reply({ embeds: [embed] });
      }

      // Parse page và filter từ args
      const page = parsePageNumber(args);
      const filter = parseFilter(args);

      if (page < 1) {
        const embed = createWarningEmbed({
          title: 'Trang không hợp lệ!',
          description: 'Số trang phải là số dương.',
        });
        return message.reply({ embeds: [embed] });
      }

      // Build query
      const query = buildConfessionQuery(message.guild.id, filter);

      // Count total
      const total = await Confession.countDocuments(query);
      const totalPages = Math.ceil(total / VALIDATION.ITEMS_PER_PAGE);

      if (total === 0) {
        const embed = createWarningEmbed({
          title: 'Không có confession nào!',
          description: 'Chưa có confession nào trong hệ thống.',
        });
        return message.reply({ embeds: [embed] });
      }

      // Validate page
      if (page > totalPages) {
        const embed = createWarningEmbed({
          title: 'Trang không tồn tại!',
          description: `Chỉ có ${totalPages} trang.`,
        });
        return message.reply({ embeds: [embed] });
      }

      // Query confessions với pagination
      const skip = (page - 1) * VALIDATION.ITEMS_PER_PAGE;
      const confessions = await Confession.find(query)
        .sort({ confessionId: -1 }) // Mới nhất trước
        .skip(skip)
        .limit(VALIDATION.ITEMS_PER_PAGE)
        .lean();

      // Build embed
      const embed = new EmbedBuilder()
        .setColor(EMBED_COLORS.INFO)
        .setTitle('📋 Danh sách Confessions')
        .setFooter({
          text: `Trang ${page}/${totalPages} | Tổng: ${total} confession${
            filter !== FILTERS.ALL ? ` (${filter})` : ''
          }`,
        })
        .setTimestamp();

      // Add fields cho mỗi confession
      const fields = confessions.map(createConfessionListField);
      embed.addFields(fields);

      // Tạo buttons navigation và filter
      const navRow = createNavigationButtons(
        filter,
        message.author.id,
        page,
        totalPages
      );
      const filterRow = createFilterButtons(filter, message.author.id);

      await message.reply({
        embeds: [embed],
        components: [navRow, filterRow],
      });
    } catch (error) {
      console.error('❌ Lỗi lệnh cfslist:', error);
      const errorEmbed = createErrorEmbed({
        title: 'Có lỗi xảy ra!',
        description:
          'Vui lòng thử lại hoặc liên hệ Admin nếu lỗi vẫn tiếp tục.',
      });
      await message.reply({ embeds: [errorEmbed] });
    }
  },
};
