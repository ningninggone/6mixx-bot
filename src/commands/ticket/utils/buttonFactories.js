import { ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js';
import { BUTTON_PREFIXES, FILTERS } from '../../../config/ticket.js';
import { MESSAGES } from '../../../messages/ticket.js';

/**
 * Tạo navigation buttons cho pagination
 * @param {string} filter - Current filter
 * @param {string} userId - User ID
 * @param {number} currentPage - Current page number
 * @param {number} totalPages - Total pages
 * @returns {ActionRowBuilder} Row với navigation buttons
 */
export function createNavigationButtons(
  filter,
  userId,
  currentPage,
  totalPages
) {
  return new ActionRowBuilder().addComponents(
    new ButtonBuilder({
      customId: `${BUTTON_PREFIXES.LIST_FIRST}${filter}_${userId}`,
      label: MESSAGES.BUTTON_LABELS.FIRST,
      style: ButtonStyle.Secondary,
      disabled: currentPage === 1,
    }),
    new ButtonBuilder({
      customId: `${BUTTON_PREFIXES.LIST_PREV}${filter}_${userId}`,
      label: MESSAGES.BUTTON_LABELS.PREV,
      style: ButtonStyle.Secondary,
      disabled: currentPage === 1,
    }),
    new ButtonBuilder({
      customId: `${BUTTON_PREFIXES.LIST_NEXT}${filter}_${userId}`,
      label: MESSAGES.BUTTON_LABELS.NEXT,
      style: ButtonStyle.Secondary,
      disabled: currentPage >= totalPages,
    }),
    new ButtonBuilder({
      customId: `${BUTTON_PREFIXES.LIST_LAST}${filter}_${userId}`,
      label: MESSAGES.BUTTON_LABELS.LAST,
      style: ButtonStyle.Secondary,
      disabled: currentPage >= totalPages,
    })
  );
}

/**
 * Tạo filter buttons
 * @param {string} currentFilter - Current filter
 * @param {string} userId - User ID
 * @returns {ActionRowBuilder} Row với filter buttons
 */
export function createFilterButtons(currentFilter, userId) {
  return new ActionRowBuilder().addComponents(
    new ButtonBuilder({
      customId: `${BUTTON_PREFIXES.FILTER_ALL}${userId}`,
      label: MESSAGES.BUTTON_LABELS.FILTER_ALL,
      style: ButtonStyle.Secondary,
      disabled: currentFilter === FILTERS.ALL,
    }),
    new ButtonBuilder({
      customId: `${BUTTON_PREFIXES.FILTER_OPEN}${userId}`,
      label: MESSAGES.BUTTON_LABELS.FILTER_OPEN,
      style: ButtonStyle.Success,
      disabled: currentFilter === FILTERS.OPEN,
    }),
    new ButtonBuilder({
      customId: `${BUTTON_PREFIXES.FILTER_CLOSED}${userId}`,
      label: MESSAGES.BUTTON_LABELS.FILTER_CLOSED,
      style: ButtonStyle.Danger,
      disabled: currentFilter === FILTERS.CLOSED,
    })
  );
}

