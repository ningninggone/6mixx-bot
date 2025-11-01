import {
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
} from 'discord.js';
import { hasAdministratorPermission } from '../../utils/checkPermissions.js';
import {
  createErrorEmbed,
  createWarningEmbed,
} from '../../utils/createEmbed.js';
import { Confession } from '../../database/models/Confession.js';
import { EMBED_COLORS } from '../constants/config.js';

const ITEMS_PER_PAGE = 10;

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

      // Parse page và filter từ args (có thể mở rộng sau)
      const page = args[0] ? parseInt(args[0], 10) : 1;
      const filter = args[1] || 'all'; // all, pending, approved

      if (isNaN(page) || page < 1) {
        const embed = createWarningEmbed({
          title: 'Trang không hợp lệ!',
          description: 'Số trang phải là số dương.',
        });
        return message.reply({ embeds: [embed] });
      }

      // Build query
      const query = { guildId: message.guild.id };
      if (filter === 'pending') {
        query.status = 'pending';
      } else if (filter === 'approved') {
        query.status = 'approved';
      } else if (filter === 'deleted') {
        query.status = 'deleted';
      }
      // filter === 'all' thì không thêm điều kiện

      // Count total
      const total = await Confession.countDocuments(query);
      const totalPages = Math.ceil(total / ITEMS_PER_PAGE);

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
      const skip = (page - 1) * ITEMS_PER_PAGE;
      const confessions = await Confession.find(query)
        .sort({ confessionId: -1 }) // Mới nhất trước
        .skip(skip)
        .limit(ITEMS_PER_PAGE)
        .lean();

      // Build embed
      const embed = new EmbedBuilder()
        .setColor(EMBED_COLORS.INFO)
        .setTitle('📋 Danh sách Confessions')
        .setFooter({
          text: `Trang ${page}/${totalPages} | Tổng: ${total} confession${
            filter !== 'all' ? ` (${filter})` : ''
          }`,
        })
        .setTimestamp();

      // Map status sang tiếng Việt
      const statusMap = {
        pending: 'Chờ duyệt',
        approved: 'Đã duyệt',
        rejected: 'Từ chối',
        deleted: 'Đã xóa',
      };

      // Add fields cho mỗi confession
      const fields = confessions.map((cfs) => {
        const statusEmoji =
          cfs.status === 'approved'
            ? '✅'
            : cfs.status === 'rejected'
            ? '❌'
            : cfs.status === 'deleted'
            ? '🗑️'
            : '⏳';
        const statusText = statusMap[cfs.status] || cfs.status;
        const author = cfs.isAnonymous ? 'Ẩn danh' : cfs.authorName;
        const preview =
          cfs.content.length > 100
            ? cfs.content.substring(0, 100) + '...'
            : cfs.content;

        return {
          name: `${statusEmoji} Confession #${cfs.confessionId} - ${statusText}`,
          value: `**Tác giả:** ${author}\n**Nội dung:** ${preview}`,
          inline: false,
        };
      });

      embed.addFields(fields);

      // Tạo buttons navigation
      const navRow = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId(`cfs_list_first_${filter}_${message.author.id}`)
          .setLabel('<<')
          .setStyle(ButtonStyle.Secondary)
          .setDisabled(page === 1),
        new ButtonBuilder()
          .setCustomId(`cfs_list_prev_${filter}_${message.author.id}`)
          .setLabel('<')
          .setStyle(ButtonStyle.Secondary)
          .setDisabled(page === 1),
        new ButtonBuilder()
          .setCustomId(`cfs_list_next_${filter}_${message.author.id}`)
          .setLabel('>')
          .setStyle(ButtonStyle.Secondary)
          .setDisabled(page >= totalPages),
        new ButtonBuilder()
          .setCustomId(`cfs_list_last_${filter}_${message.author.id}`)
          .setLabel('>>')
          .setStyle(ButtonStyle.Secondary)
          .setDisabled(page >= totalPages)
      );

      // Tạo buttons filter (thứ tự: Tất cả | Đã duyệt | Đang chờ | Đã xóa)
      const filterRow = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId(`cfs_filter_all_${message.author.id}`)
          .setLabel('📋 Tất cả')
          .setStyle(ButtonStyle.Primary)
          .setDisabled(filter === 'all'),
        new ButtonBuilder()
          .setCustomId(`cfs_filter_approved_${message.author.id}`)
          .setLabel('✅ Đã duyệt')
          .setStyle(ButtonStyle.Primary)
          .setDisabled(filter === 'approved'),
        new ButtonBuilder()
          .setCustomId(`cfs_filter_pending_${message.author.id}`)
          .setLabel('⏳ Đang chờ')
          .setStyle(ButtonStyle.Primary)
          .setDisabled(filter === 'pending'),
        new ButtonBuilder()
          .setCustomId(`cfs_filter_deleted_${message.author.id}`)
          .setLabel('🗑️ Đã xóa')
          .setStyle(ButtonStyle.Primary)
          .setDisabled(filter === 'deleted')
      );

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
