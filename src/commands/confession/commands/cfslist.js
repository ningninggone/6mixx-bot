/**
 * cfslist - List confessions with pagination and filters
 */

// External dependencies
import { ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js';
import { hasAdministratorPermission } from '../../../utils/checkPermissions.js';
import {
  createErrorEmbed,
  createWarningEmbed,
  createInfoEmbed
} from '../../../utils/createEmbed.js';

// Feature imports
import { confessionService } from '../services/index.js';
import { MESSAGES } from '../utils/messages.js';
import { BUTTON_PREFIXES, FILTERS } from '../utils/config.js';
import { logger } from '../../../utils/logger.js';
import {
  parsePageNumber,
  parseFilter,
  createConfessionListField,
  getStatusText
} from '../utils/helpers.js';

export default {
  name: 'cfslist',
  aliases: ['cfss'],
  description: 'Danh sách confession với phân trang và filter',

  async execute(message, args) {
    try {
      // Validation: Check Manage Channels permission
      if (!hasAdministratorPermission(message.member)) {
        return message.reply({
          embeds: [
            createErrorEmbed({
              title: MESSAGES.PERMISSIONS.NO_PERMISSION.title,
              description: MESSAGES.PERMISSIONS.NO_PERMISSION.description('Quản Trị')
            })
          ]
        });
      }

      // Parse page and filter
      const page = parsePageNumber(args);
      const filter = parseFilter(args);

      // Get confessions list from service
      const result = await confessionService.getConfessionsList(message.guild.id, page, filter);

      if (!result.success) {
        if (result.error === 'INVALID_PAGE' && result.details?.totalPages) {
          const embed = createWarningEmbed({
            title: MESSAGES.WARNINGS.INVALID_PAGE_NUMBER.title,
            description: MESSAGES.WARNINGS.INVALID_PAGE_NUMBER.description(
              result.details.totalPages
            )
          });
          return message.reply({ embeds: [embed] });
        }

        const embed = createErrorEmbed({
          title: MESSAGES.ERRORS.CANNOT_LOAD_LIST.title,
          description: MESSAGES.ERRORS.CANNOT_LOAD_LIST.description
        });
        return message.reply({ embeds: [embed] });
      }

      const { confessions, currentPage, totalPages, total } = result.data;

      // Check if empty
      if (total === 0) {
        const embed = createWarningEmbed({
          title: MESSAGES.WARNINGS.NO_CONFESSIONS.title,
          description: MESSAGES.WARNINGS.NO_CONFESSIONS.description
        });
        return message.reply({ embeds: [embed] });
      }

      // Build embed
      const embed = createInfoEmbed({
        title: MESSAGES.INFO.LIST_TITLE,
        fields: [],
        footer: {
          text: `Trang ${currentPage}/${totalPages} | Tổng: ${total} confession${
            filter !== FILTERS.ALL ? ` (${getStatusText(filter)})` : ''
          }`
        },
        hasTimestamp: true
      });

      // Add fields for each confession
      const fields = confessions.map(createConfessionListField);
      embed.addFields(fields);

      // Create navigation and filter buttons
      const navRow = createNavigationButtons(filter, currentPage, totalPages);
      const filterRow = createFilterButtons(filter);

      await message.reply({
        embeds: [embed],
        components: [navRow, filterRow]
      });
    } catch (error) {
      logger.error('[CFSLIST] Command error', error, {
        module: 'CfsListCommand',
        function: 'execute',
        user: message.author?.id
      });
      const errorEmbed = createErrorEmbed({
        title: MESSAGES.ERRORS.CANNOT_LOAD_LIST.title,
        description: MESSAGES.ERRORS.CANNOT_LOAD_LIST.description
      });
      await message.reply({ embeds: [errorEmbed] }).catch(() => {});
    }
  }
};

/**
 * Create navigation buttons for pagination
 * @param {string} filter - Current filter
 * @param {number} currentPage - Current page number
 * @param {number} totalPages - Total pages
 * @returns {ActionRowBuilder}
 */
function createNavigationButtons(filter, currentPage, totalPages) {
  return new ActionRowBuilder().addComponents(
    new ButtonBuilder({
      customId: `${BUTTON_PREFIXES.LIST_FIRST}${filter}_${currentPage}`,
      label: MESSAGES.BUTTON_LABELS.FIRST,
      style: ButtonStyle.Secondary,
      disabled: currentPage === 1
    }),
    new ButtonBuilder({
      customId: `${BUTTON_PREFIXES.LIST_PREV}${filter}_${currentPage}`,
      label: MESSAGES.BUTTON_LABELS.PREV,
      style: ButtonStyle.Secondary,
      disabled: currentPage === 1
    }),
    new ButtonBuilder({
      customId: `${BUTTON_PREFIXES.LIST_NEXT}${filter}_${currentPage}`,
      label: MESSAGES.BUTTON_LABELS.NEXT,
      style: ButtonStyle.Secondary,
      disabled: currentPage >= totalPages
    }),
    new ButtonBuilder({
      customId: `${BUTTON_PREFIXES.LIST_LAST}${filter}_${currentPage}`,
      label: MESSAGES.BUTTON_LABELS.LAST,
      style: ButtonStyle.Secondary,
      disabled: currentPage >= totalPages
    })
  );
}

/**
 * Create filter buttons
 * @param {string} currentFilter - Current filter
 * @returns {ActionRowBuilder}
 */
function createFilterButtons(currentFilter) {
  return new ActionRowBuilder().addComponents(
    new ButtonBuilder({
      customId: `${BUTTON_PREFIXES.FILTER_ALL}`,
      label: MESSAGES.BUTTON_LABELS.FILTER_ALL,
      style: ButtonStyle.Secondary,
      disabled: currentFilter === FILTERS.ALL
    }),
    new ButtonBuilder({
      customId: `${BUTTON_PREFIXES.FILTER_APPROVED}`,
      label: MESSAGES.BUTTON_LABELS.FILTER_APPROVED,
      style: ButtonStyle.Success,
      disabled: currentFilter === FILTERS.APPROVED
    }),
    new ButtonBuilder({
      customId: `${BUTTON_PREFIXES.FILTER_PENDING}`,
      label: MESSAGES.BUTTON_LABELS.FILTER_PENDING,
      style: ButtonStyle.Primary,
      disabled: currentFilter === FILTERS.PENDING
    }),
    new ButtonBuilder({
      customId: `${BUTTON_PREFIXES.FILTER_DELETED}`,
      label: MESSAGES.BUTTON_LABELS.FILTER_DELETED,
      style: ButtonStyle.Danger,
      disabled: currentFilter === FILTERS.DELETED
    })
  );
}
