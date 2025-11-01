import { ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js';
import { BUTTON_PREFIXES, CONFESSION_STATUS, FILTERS } from '../../../config/confession.js';
import { MESSAGES } from '../../../messages/confession.js';

/**
 * Tạo buttons cho approval channel
 * @param {number} confessionId - Confession ID
 * @returns {ActionRowBuilder} Row với buttons
 */
export function createApprovalButtons(confessionId) {
  return new ActionRowBuilder().addComponents(
    new ButtonBuilder({
      customId: `${BUTTON_PREFIXES.APPROVE}${confessionId}`,
      label: MESSAGES.BUTTON_LABELS.APPROVE,
      style: ButtonStyle.Success,
    }),
    new ButtonBuilder({
      customId: `${BUTTON_PREFIXES.REJECT}${confessionId}`,
      label: MESSAGES.BUTTON_LABELS.REJECT,
      style: ButtonStyle.Danger,
    }),
    new ButtonBuilder({
      customId: `${BUTTON_PREFIXES.EDIT_TITLE}${confessionId}`,
      label: MESSAGES.BUTTON_LABELS.EDIT_TITLE,
      style: ButtonStyle.Secondary,
    }),
    new ButtonBuilder({
      customId: `${BUTTON_PREFIXES.EDIT_CONTENT}${confessionId}`,
      label: MESSAGES.BUTTON_LABELS.EDIT_CONTENT,
      style: ButtonStyle.Secondary,
    })
  );
}

/**
 * Tạo buttons động theo status cho cfsinfo command
 * @param {string} status - Confession status
 * @param {number} confessionId - Confession ID
 * @returns {ActionRowBuilder|null} Row với buttons hoặc null nếu không có buttons
 */
export function createInfoButtons(status, confessionId) {
  const buttonsRow = new ActionRowBuilder();

  if (status === CONFESSION_STATUS.PENDING) {
    // Pending: [Duyệt, Không duyệt, Sửa tiêu đề, Sửa nội dung, Xóa]
    buttonsRow.addComponents(
      new ButtonBuilder({
        customId: `${BUTTON_PREFIXES.INFO_APPROVE}${confessionId}`,
        label: MESSAGES.BUTTON_LABELS.APPROVE,
        style: ButtonStyle.Success,
      }),
      new ButtonBuilder({
        customId: `${BUTTON_PREFIXES.INFO_REJECT}${confessionId}`,
        label: MESSAGES.BUTTON_LABELS.REJECT,
        style: ButtonStyle.Danger,
      }),
      new ButtonBuilder({
        customId: `${BUTTON_PREFIXES.INFO_EDIT_TITLE}${confessionId}`,
        label: MESSAGES.BUTTON_LABELS.EDIT_TITLE,
        style: ButtonStyle.Secondary,
      }),
      new ButtonBuilder({
        customId: `${BUTTON_PREFIXES.INFO_EDIT_CONTENT}${confessionId}`,
        label: MESSAGES.BUTTON_LABELS.EDIT_CONTENT,
        style: ButtonStyle.Secondary,
      }),
      new ButtonBuilder({
        customId: `${BUTTON_PREFIXES.DELETE}${confessionId}`,
        label: MESSAGES.BUTTON_LABELS.DELETE,
        style: ButtonStyle.Danger,
      })
    );
  } else if (status === CONFESSION_STATUS.APPROVED) {
    // Approved: [Sửa tiêu đề, Sửa nội dung, Xóa]
    buttonsRow.addComponents(
      new ButtonBuilder({
        customId: `${BUTTON_PREFIXES.INFO_EDIT_TITLE}${confessionId}`,
        label: MESSAGES.BUTTON_LABELS.EDIT_TITLE,
        style: ButtonStyle.Secondary,
      }),
      new ButtonBuilder({
        customId: `${BUTTON_PREFIXES.INFO_EDIT_CONTENT}${confessionId}`,
        label: MESSAGES.BUTTON_LABELS.EDIT_CONTENT,
        style: ButtonStyle.Secondary,
      }),
      new ButtonBuilder({
        customId: `${BUTTON_PREFIXES.DELETE}${confessionId}`,
        label: MESSAGES.BUTTON_LABELS.DELETE,
        style: ButtonStyle.Danger,
      })
    );
  }
  // Nếu status là 'rejected' hoặc 'deleted', không có buttons

  return buttonsRow.components.length > 0 ? buttonsRow : null;
}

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
      customId: `${BUTTON_PREFIXES.FILTER_APPROVED}${userId}`,
      label: MESSAGES.BUTTON_LABELS.FILTER_APPROVED,
      style: ButtonStyle.Success,
      disabled: currentFilter === FILTERS.APPROVED,
    }),
    new ButtonBuilder({
      customId: `${BUTTON_PREFIXES.FILTER_PENDING}${userId}`,
      label: MESSAGES.BUTTON_LABELS.FILTER_PENDING,
      style: ButtonStyle.Primary,
      disabled: currentFilter === FILTERS.PENDING,
    }),
    new ButtonBuilder({
      customId: `${BUTTON_PREFIXES.FILTER_DELETED}${userId}`,
      label: MESSAGES.BUTTON_LABELS.FILTER_DELETED,
      style: ButtonStyle.Danger,
      disabled: currentFilter === FILTERS.DELETED,
    })
  );
}

/**
 * Tạo confirmation buttons cho delete action
 * @param {number} confessionId - Confession ID
 * @returns {ActionRowBuilder} Row với confirmation buttons
 */
export function createDeleteConfirmButtons(confessionId) {
  return new ActionRowBuilder().addComponents(
    new ButtonBuilder({
      customId: `${BUTTON_PREFIXES.DELETE_CONFIRM}${confessionId}`,
      label: MESSAGES.BUTTON_LABELS.DELETE_CONFIRM,
      style: ButtonStyle.Success,
    }),
    new ButtonBuilder({
      customId: `${BUTTON_PREFIXES.DELETE_CANCEL}${confessionId}`,
      label: MESSAGES.BUTTON_LABELS.DELETE_CANCEL,
      style: ButtonStyle.Danger,
    })
  );
}

/**
 * Tạo submit buttons cho guide thread
 * @returns {ActionRowBuilder} Row với submit buttons
 */
export function createSubmitButtons() {
  return new ActionRowBuilder().addComponents(
    new ButtonBuilder({
      customId: `${BUTTON_PREFIXES.SUBMIT}named`,
      label: MESSAGES.BUTTON_LABELS.SUBMIT_NAMED,
      style: ButtonStyle.Primary,
    }),
    new ButtonBuilder({
      customId: `${BUTTON_PREFIXES.SUBMIT}anonymous`,
      label: MESSAGES.BUTTON_LABELS.SUBMIT_ANONYMOUS,
      style: ButtonStyle.Secondary,
    })
  );
}

/**
 * Tạo comment button cho published confession
 * @param {number} confessionId - Confession ID
 * @returns {ActionRowBuilder} Row với comment button
 */
export function createCommentButton(confessionId) {
  return new ActionRowBuilder().addComponents(
    new ButtonBuilder({
      customId: `${BUTTON_PREFIXES.COMMENT}${confessionId}`,
      label: MESSAGES.BUTTON_LABELS.COMMENT_ANONYMOUS,
      style: ButtonStyle.Secondary,
    })
  );
}
