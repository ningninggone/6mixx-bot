import { hasAdministratorPermission } from '../../utils/checkPermissions.js';
import {
  createErrorEmbed,
  createWarningEmbed,
  createInfoEmbed,
} from '../../utils/createEmbed.js';
import { Ticket } from '../../database/models/Ticket.js';
import {
  VALIDATION,
  FILTERS,
  getStatusText,
  TICKET_TYPE,
} from '../../config/ticket.js';
import {
  buildTicketQuery,
  parsePageNumber,
  parseFilter,
  createTicketListField,
} from './utils/ticketHelpers.js';
import {
  createNavigationButtons,
  createFilterButtons,
} from './utils/buttonFactories.js';
import { MESSAGES } from '../../messages/ticket.js';

export default {
  name: 'feedbacklist',
  description: 'Danh sách góp ý với phân trang và filter',

  async execute(message, args) {
    try {
      // Kiểm tra quyền Admin
      if (!hasAdministratorPermission(message.member)) {
        const embed = createErrorEmbed(
          MESSAGES.ERRORS.INSUFFICIENT_PERMISSION_LIST
        );
        return message.reply({ embeds: [embed] });
      }

      // Parse page và filter từ args
      const page = parsePageNumber(args);
      const filter = parseFilter(args);

      if (page < 1) {
        const embed = createWarningEmbed(MESSAGES.WARNINGS.INVALID_PAGE);
        return message.reply({ embeds: [embed] });
      }

      // Build query
      const query = buildTicketQuery(
        message.guild.id,
        TICKET_TYPE.FEEDBACK,
        filter
      );

      // Count total
      const total = await Ticket.countDocuments(query);
      const totalPages = Math.ceil(total / VALIDATION.ITEMS_PER_PAGE);

      if (total === 0) {
        const embed = createWarningEmbed(MESSAGES.WARNINGS.NO_TICKETS);
        return message.reply({ embeds: [embed] });
      }

      // Validate page
      if (page > totalPages) {
        const embed = createWarningEmbed({
          title: MESSAGES.WARNINGS.INVALID_PAGE_NUMBER.title,
          description:
            MESSAGES.WARNINGS.INVALID_PAGE_NUMBER.description(totalPages),
        });
        return message.reply({ embeds: [embed] });
      }

      // Query tickets với pagination
      const skip = (page - 1) * VALIDATION.ITEMS_PER_PAGE;
      const tickets = await Ticket.find(query)
        .sort({ ticketId: -1 }) // Mới nhất trước
        .skip(skip)
        .limit(VALIDATION.ITEMS_PER_PAGE)
        .lean();

      // Build embed
      const embed = createInfoEmbed({
        title: MESSAGES.INFO.LIST_TITLE_FEEDBACK,
        fields: [],
        footer: {
          text: `Trang ${page}/${totalPages} | Tổng: ${total} ticket${
            filter !== FILTERS.ALL ? ` (${getStatusText(filter)})` : ''
          }`,
        },
        hasTimestamp: true,
      });

      // Add fields cho mỗi ticket
      const fields = tickets.map(createTicketListField);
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
      console.error('❌ Lỗi lệnh feedbacklist:', error);
      const errorEmbed = createErrorEmbed(MESSAGES.ERRORS.CANNOT_LOAD_LIST);
      await message.reply({ embeds: [errorEmbed] });
    }
  },
};
