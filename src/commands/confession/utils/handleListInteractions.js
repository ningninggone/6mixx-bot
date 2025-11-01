import {
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  MessageFlags,
} from 'discord.js';
import { Confession } from '../../../database/models/Confession.js';
import { EMBED_COLORS } from '../../constants/config.js';
import { createErrorEmbed } from '../../../utils/createEmbed.js';

const ITEMS_PER_PAGE = 10;

/**
 * Handle pagination và filter buttons cho cfslist
 * @param {Object} interaction - Discord button interaction
 */
export async function handleListInteractions(interaction) {
  try {
    const { customId, user, guild, message } = interaction;

    // Parse customId: cfs_list_{action}_{filter}_{userId} hoặc cfs_filter_{filter}_{userId}
    const parts = customId.split('_');
    if (parts.length < 4) return;

    const type = parts[1]; // 'list' hoặc 'filter'
    const actionOrFilter = parts[2]; // 'first', 'prev', 'next', 'last' hoặc 'pending', 'approved', 'all'

    let filter = 'all';
    let userId = '';

    if (type === 'filter') {
      // Filter button: cfs_filter_{filter}_{userId}
      // parts[2] = filter, parts[3] = userId
      filter = actionOrFilter;
      userId = parts[3];
    } else {
      // List button: cfs_list_{action}_{filter}_{userId}
      // parts[2] = action, parts[3] = filter, parts[4] = userId
      filter = parts[3];
      userId = parts[4];
    }

    // Kiểm tra user ID khớp
    if (user.id !== userId) {
      await interaction.reply({
        content: '❌ Bạn không phải người gửi lệnh này!',
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    // Xác định page hiện tại
    let currentPage = 1;

    if (type === 'filter') {
      // Reset về trang 1 khi filter
      currentPage = 1;
    } else {
      // Lấy page hiện tại từ footer của embed
      const footerText = message.embeds[0]?.footer?.text || '';
      const pageMatch = footerText.match(/Trang (\d+)\//);
      if (pageMatch) {
        currentPage = parseInt(pageMatch[1], 10);
      }

      // Calculate page mới
      if (actionOrFilter === 'first') {
        currentPage = 1;
      } else if (actionOrFilter === 'prev') {
        currentPage = Math.max(1, currentPage - 1);
      } else if (actionOrFilter === 'next') {
        currentPage = currentPage + 1;
      } else if (actionOrFilter === 'last') {
        // Sẽ tính sau khi có totalPages
      }
    }

    // Build query
    const query = { guildId: guild.id };
    if (filter === 'pending') {
      query.status = 'pending';
    } else if (filter === 'approved') {
      query.status = 'approved';
    } else if (filter === 'deleted') {
      query.status = 'deleted';
    }

    // Count total
    const total = await Confession.countDocuments(query);
    const totalPages = Math.ceil(total / ITEMS_PER_PAGE);

    if (total === 0) {
      const embed = createErrorEmbed({
        title: 'Không có confession nào!',
        description: 'Chưa có confession nào với filter này.',
      });
      await interaction.update({ embeds: [embed], components: [] });
      return;
    }

    // Nếu là 'last', set currentPage = totalPages
    if (type === 'list' && actionOrFilter === 'last') {
      currentPage = totalPages;
    }

    // Validate page
    if (currentPage > totalPages) {
      currentPage = totalPages;
    }
    if (currentPage < 1) {
      currentPage = 1;
    }

    // Query confessions với pagination
    const skip = (currentPage - 1) * ITEMS_PER_PAGE;
    const confessions = await Confession.find(query)
      .sort({ confessionId: -1 })
      .skip(skip)
      .limit(ITEMS_PER_PAGE)
      .lean();

    // Build embed
    const embed = new EmbedBuilder()
      .setColor(EMBED_COLORS.INFO)
      .setTitle('📋 Danh sách Confessions')
      .setFooter({
        text: `Trang ${currentPage}/${totalPages} | Tổng: ${total} confession${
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
        .setCustomId(`cfs_list_first_${filter}_${userId}`)
        .setLabel('<<')
        .setStyle(ButtonStyle.Secondary)
        .setDisabled(currentPage === 1),
      new ButtonBuilder()
        .setCustomId(`cfs_list_prev_${filter}_${userId}`)
        .setLabel('<')
        .setStyle(ButtonStyle.Secondary)
        .setDisabled(currentPage === 1),
      new ButtonBuilder()
        .setCustomId(`cfs_list_next_${filter}_${userId}`)
        .setLabel('>')
        .setStyle(ButtonStyle.Secondary)
        .setDisabled(currentPage >= totalPages),
      new ButtonBuilder()
        .setCustomId(`cfs_list_last_${filter}_${userId}`)
        .setLabel('>>')
        .setStyle(ButtonStyle.Secondary)
        .setDisabled(currentPage >= totalPages)
    );

    // Tạo buttons filter (thứ tự: Tất cả | Đã duyệt | Đang chờ | Đã xóa)
    const filterRow = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId(`cfs_filter_all_${userId}`)
        .setLabel('📋 Tất cả')
        .setStyle(ButtonStyle.Primary)
        .setDisabled(filter === 'all'),
      new ButtonBuilder()
        .setCustomId(`cfs_filter_approved_${userId}`)
        .setLabel('✅ Đã duyệt')
        .setStyle(ButtonStyle.Primary)
        .setDisabled(filter === 'approved'),
      new ButtonBuilder()
        .setCustomId(`cfs_filter_pending_${userId}`)
        .setLabel('⏳ Đang chờ')
        .setStyle(ButtonStyle.Primary)
        .setDisabled(filter === 'pending'),
      new ButtonBuilder()
        .setCustomId(`cfs_filter_deleted_${userId}`)
        .setLabel('🗑️ Đã xóa')
        .setStyle(ButtonStyle.Primary)
        .setDisabled(filter === 'deleted')
    );

    await interaction.update({
      embeds: [embed],
      components: [navRow, filterRow],
    });
  } catch (error) {
    console.error('❌ Lỗi handleListInteractions:', error);
    if (!interaction.replied && !interaction.deferred) {
      const errorEmbed = createErrorEmbed({
        title: 'Có lỗi xảy ra!',
        description: 'Không thể cập nhật danh sách. Vui lòng thử lại.',
      });
      await interaction
        .reply({ embeds: [errorEmbed], flags: MessageFlags.Ephemeral })
        .catch(() => {});
    } else {
      await interaction
        .followUp({
          content: '❌ Có lỗi xảy ra khi cập nhật danh sách.',
          flags: MessageFlags.Ephemeral,
        })
        .catch(() => {});
    }
  }
}
