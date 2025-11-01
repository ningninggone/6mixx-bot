import { MessageFlags } from 'discord.js';
import { Confession } from '../../../database/models/Confession.js';
import {
  createErrorEmbed,
  createInfoEmbed,
  createWarningEmbed,
} from '../../../utils/createEmbed.js';
import { VALIDATION, FILTERS, getStatusText } from '../../../config/confession.js';
import {
  buildConfessionQuery,
  createConfessionListField,
} from './confessionHelpers.js';
import {
  createNavigationButtons,
  createFilterButtons,
} from './buttonFactories.js';
import { MESSAGES } from '../../../messages/confession.js';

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
    const actionOrFilter = parts[2]; // 'first', 'prev', 'next', 'last' hoặc filter value

    let filter = FILTERS.ALL;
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
      const errorEmbed = createErrorEmbed(
        MESSAGES.ERRORS.NOT_AUTHORIZED_COMMAND
      );
      await interaction.reply({
        embeds: [errorEmbed],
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
    const query = buildConfessionQuery(guild.id, filter);

    // Count total
    const total = await Confession.countDocuments(query);
    const totalPages = Math.ceil(total / VALIDATION.ITEMS_PER_PAGE);

    if (total === 0) {
      // Vẫn giữ filter buttons để user có thể chuyển filter khác
      const embed = createWarningEmbed(MESSAGES.WARNINGS.NO_CONFESSIONS_FILTER);
      const filterRow = createFilterButtons(filter, userId);
      await interaction.update({ embeds: [embed], components: [filterRow] });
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
    const skip = (currentPage - 1) * VALIDATION.ITEMS_PER_PAGE;
    const confessions = await Confession.find(query)
      .sort({ confessionId: -1 })
      .skip(skip)
      .limit(VALIDATION.ITEMS_PER_PAGE)
      .lean();

    // Build embed
    const embed = createInfoEmbed({
      title: MESSAGES.INFO.LIST_TITLE,
      fields: [],
      footer: {
        text: `Trang ${currentPage}/${totalPages} | Tổng: ${total} confession${
          filter !== FILTERS.ALL ? ` (${getStatusText(filter)})` : ''
        }`,
      },
      hasTimestamp: true,
    });

    // Add fields cho mỗi confession
    const fields = confessions.map(createConfessionListField);
    embed.addFields(fields);

    // Tạo buttons navigation và filter
    const navRow = createNavigationButtons(
      filter,
      userId,
      currentPage,
      totalPages
    );
    const filterRow = createFilterButtons(filter, userId);

    await interaction.update({
      embeds: [embed],
      components: [navRow, filterRow],
    });
  } catch (error) {
    console.error('❌ Lỗi handleListInteractions:', error);
    if (!interaction.replied && !interaction.deferred) {
      const errorEmbed = createErrorEmbed(MESSAGES.ERRORS.CANNOT_UPDATE_LIST);
      await interaction
        .reply({ embeds: [errorEmbed], flags: MessageFlags.Ephemeral })
        .catch(() => {});
    } else {
      const errorEmbed = createErrorEmbed(
        MESSAGES.ERRORS.CANNOT_UPDATE_LIST_SIMPLE
      );
      await interaction
        .followUp({
          embeds: [errorEmbed],
          flags: MessageFlags.Ephemeral,
        })
        .catch(() => {});
    }
  }
}
