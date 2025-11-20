/**
 * Report List Command
 * Display list of reports with pagination and filter
 */

// External dependencies
import { ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js';
import { hasAdministratorPermission } from '../../../utils/checkPermissions.js';
import {
  createErrorEmbed,
  createWarningEmbed,
  createInfoEmbed
} from '../../../utils/createEmbed.js';
import { logger } from '../../../utils/logger.js';

// Feature imports
import { ticketService } from '../services/index.js';
import { MESSAGES } from '../utils/messages.js';
import { TICKET_TYPE, FILTERS, BUTTON_PREFIXES } from '../utils/constants.js';
import {
  parsePageNumber,
  parseFilter,
  createTicketListField,
  getStatusText
} from '../utils/helpers.js';

/**
 * Create navigation buttons for pagination
 * @private
 */
function createNavigationButtons(filter, userId, currentPage, totalPages) {
  return new ActionRowBuilder().addComponents(
    new ButtonBuilder({
      customId: `${BUTTON_PREFIXES.LIST_FIRST}${filter}_${userId}`,
      label: MESSAGES.BUTTON_LABELS.FIRST,
      style: ButtonStyle.Secondary,
      disabled: currentPage === 1
    }),
    new ButtonBuilder({
      customId: `${BUTTON_PREFIXES.LIST_PREV}${filter}_${userId}`,
      label: MESSAGES.BUTTON_LABELS.PREV,
      style: ButtonStyle.Secondary,
      disabled: currentPage === 1
    }),
    new ButtonBuilder({
      customId: `${BUTTON_PREFIXES.LIST_NEXT}${filter}_${userId}`,
      label: MESSAGES.BUTTON_LABELS.NEXT,
      style: ButtonStyle.Secondary,
      disabled: currentPage >= totalPages
    }),
    new ButtonBuilder({
      customId: `${BUTTON_PREFIXES.LIST_LAST}${filter}_${userId}`,
      label: MESSAGES.BUTTON_LABELS.LAST,
      style: ButtonStyle.Secondary,
      disabled: currentPage >= totalPages
    })
  );
}

/**
 * Create filter buttons
 * @private
 */
function createFilterButtons(currentFilter, userId) {
  return new ActionRowBuilder().addComponents(
    new ButtonBuilder({
      customId: `${BUTTON_PREFIXES.FILTER_ALL}${userId}`,
      label: MESSAGES.BUTTON_LABELS.FILTER_ALL,
      style: ButtonStyle.Secondary,
      disabled: currentFilter === FILTERS.ALL
    }),
    new ButtonBuilder({
      customId: `${BUTTON_PREFIXES.FILTER_OPEN}${userId}`,
      label: MESSAGES.BUTTON_LABELS.FILTER_OPEN,
      style: ButtonStyle.Success,
      disabled: currentFilter === FILTERS.OPEN
    }),
    new ButtonBuilder({
      customId: `${BUTTON_PREFIXES.FILTER_CLOSED}${userId}`,
      label: MESSAGES.BUTTON_LABELS.FILTER_CLOSED,
      style: ButtonStyle.Danger,
      disabled: currentFilter === FILTERS.CLOSED
    })
  );
}

export default {
  name: 'reportlist',
  aliases: ['rps'],
  description: 'Danh sách báo cáo với phân trang và filter',

  async execute(message, args) {
    try {
      // Validation: Check Administrator permission
      if (!hasAdministratorPermission(message.member)) {
        return message.reply({
          embeds: [
            createErrorEmbed({
              title: MESSAGES.PERMISSIONS.NO_PERMISSION.TITLE,
              description: MESSAGES.PERMISSIONS.NO_PERMISSION.DESCRIPTION('Quản Trị')
            })
          ]
        });
      }

      // Parse page and filter from args
      const page = parsePageNumber(args);
      const filter = parseFilter(args);

      // Get ticket list from service
      const result = await ticketService.getTicketList(
        message.guild.id,
        TICKET_TYPE.REPORT,
        filter,
        page
      );

      if (!result.success) {
        let errorMsg = MESSAGES.ERRORS.CANNOT_LOAD_LIST;
        if (result.error === 'INVALID_INPUT' && result.details) {
          errorMsg = {
            title: MESSAGES.WARNINGS.INVALID_PAGE_NUMBER.title,
            description: MESSAGES.WARNINGS.INVALID_PAGE_NUMBER.description(
              result.details.totalPages
            )
          };
        }

        const embed = createErrorEmbed(errorMsg);
        return message.reply({ embeds: [embed] });
      }

      const { tickets, total, totalPages, currentPage } = result.data;

      // Handle no tickets
      if (total === 0) {
        const embed = createWarningEmbed({
          title: MESSAGES.WARNINGS.NO_TICKETS.TITLE,
          description: MESSAGES.WARNINGS.NO_TICKETS.DESCRIPTION
        });
        return message.reply({ embeds: [embed] });
      }

      // Build embed
      const embed = createInfoEmbed({
        title: MESSAGES.INFO.LIST_TITLE_REPORT,
        fields: tickets.map(createTicketListField),
        footer: {
          text: `Trang ${currentPage}/${totalPages} | Tổng: ${total} ticket${
            filter !== FILTERS.ALL ? ` (${getStatusText(filter)})` : ''
          }`
        },
        hasTimestamp: true
      });

      // Create buttons navigation and filter
      const navRow = createNavigationButtons(filter, message.author.id, currentPage, totalPages);
      const filterRow = createFilterButtons(filter, message.author.id);

      await message.reply({
        embeds: [embed],
        components: [navRow, filterRow]
      });
    } catch (error) {
      logger.error('[REPORTLIST] Command error', error, {
        module: 'ReportListCommand',
        function: 'execute',
        user: message.author?.id
      });
      const errorEmbed = createErrorEmbed({
        title: MESSAGES.ERRORS.CANNOT_LOAD_LIST.TITLE,
        description: MESSAGES.ERRORS.CANNOT_LOAD_LIST.DESCRIPTION
      });
      await message.reply({ embeds: [errorEmbed] });
    }
  }
};
