/**
 * TicketHandler - Handle Discord button interactions for tickets
 * Singleton pattern
 *
 * Responsibilities:
 * - Handle button clicks for ticket creation
 * - Handle button clicks for list pagination and filtering
 * - Coordinate with services
 * - Manage Discord responses
 */

import { MessageFlags } from 'discord.js';
import {
  createErrorEmbed,
  createSuccessEmbed,
  createInfoEmbed
} from '../../../utils/createEmbed.js';
import { ticketService, validationService } from '../services/index.js';
import { MESSAGES } from '../utils/messages.js';
import { TICKET_TYPE, BUTTON_PREFIXES, FILTERS } from '../utils/constants.js';
import { createTicketListField, getStatusText } from '../utils/helpers.js';
import { logger } from '../../../utils/logger.js';

class TicketHandler {
  /**
   * Handle report button click
   * @param {Object} interaction - Discord button interaction
   * @returns {Promise<void>}
   */
  async handleReportButton(interaction) {
    try {
      const { user, guild } = interaction;

      // Defer reply with error handling
      try {
        await interaction.deferReply({ flags: MessageFlags.Ephemeral });
      } catch (deferError) {
        logger.error('[TicketHandler] Failed to defer reply', deferError, {
          user: interaction.user?.id
        });
        // If defer fails, try direct reply
        const errorEmbed = createErrorEmbed(MESSAGES.ERRORS.CANNOT_CREATE_CHANNEL);
        await interaction.reply({ embeds: [errorEmbed], flags: MessageFlags.Ephemeral }).catch(() => {});
        return;
      }

      // Get config
      const configResult = await ticketService.getConfig(guild.id);
      if (!configResult.success) {
        const errorEmbed = createErrorEmbed({
          title: MESSAGES.ERRORS.NOT_SETUP_REPORT.title,
          description: MESSAGES.ERRORS.NOT_SETUP_REPORT.description
        });
        await interaction.editReply({ embeds: [errorEmbed] }).catch((editError) => {
          logger.error('[TicketHandler] Failed to edit reply for config error', editError);
        });
        return;
      }

      // Validate config
      const configValidation = validationService.validateTicketConfig(configResult.data, 'report');
      if (!configValidation.success) {
        const errorEmbed = createErrorEmbed({
          title: MESSAGES.ERRORS.NOT_SETUP_REPORT.title,
          description: MESSAGES.ERRORS.NOT_SETUP_REPORT.description
        });
        await interaction.editReply({ embeds: [errorEmbed] }).catch((editError) => {
          logger.error('[TicketHandler] Failed to edit reply for validation error', editError);
        });
        return;
      }

      // Create ticket
      const result = await ticketService.createTicket({
        guild,
        user,
        type: TICKET_TYPE.REPORT,
        categoryId: configResult.data.reportCategoryId
      });

      if (!result.success) {
        const errorMsg = this.#getErrorMessage(result.error);
        const errorEmbed = createErrorEmbed(errorMsg);
        await interaction.editReply({ embeds: [errorEmbed] }).catch((editError) => {
          logger.error('[TicketHandler] Failed to edit reply for ticket creation error', editError);
        });
        return;
      }

      // Send welcome message to channel
      const welcomeEmbed = createInfoEmbed({
        title: MESSAGES.EMBEDS.REPORT_WELCOME.title,
        description: MESSAGES.EMBEDS.REPORT_WELCOME.description,
        fields: MESSAGES.EMBEDS.REPORT_WELCOME.FIELDS,
        footer: MESSAGES.EMBEDS.REPORT_WELCOME.FOOTER
      });
      await result.data.channel.send({ embeds: [welcomeEmbed] }).catch((sendError) => {
        logger.error('[TicketHandler] Failed to send welcome message', sendError);
      });

      // Reply success to user
      const successEmbed = createSuccessEmbed({
        title: MESSAGES.SUCCESS.TICKET_CREATED.title,
        description: MESSAGES.SUCCESS.TICKET_CREATED.description(result.data.ticket.ticketId)
      });
      await interaction.editReply({ embeds: [successEmbed] }).catch((editError) => {
        logger.error('[TicketHandler] Failed to edit reply for success', editError);
      });
    } catch (error) {
      logger.error('[TicketHandler] Error in handleReportButton', error, {
        module: 'TicketHandler',
        function: 'handleReportButton',
        user: interaction.user?.id
      });
      await this.#handleError(interaction, MESSAGES.ERRORS.CANNOT_CREATE_CHANNEL);
    }
  }

  /**
   * Handle feedback button click
   * @param {Object} interaction - Discord button interaction
   * @returns {Promise<void>}
   */
  async handleFeedbackButton(interaction) {
    try {
      const { user, guild } = interaction;

      // Defer reply with error handling
      try {
        await interaction.deferReply({ flags: MessageFlags.Ephemeral });
      } catch (deferError) {
        logger.error('[TicketHandler] Failed to defer reply', deferError, {
          user: interaction.user?.id
        });
        // If defer fails, try direct reply
        const errorEmbed = createErrorEmbed(MESSAGES.ERRORS.CANNOT_CREATE_CHANNEL);
        await interaction.reply({ embeds: [errorEmbed], flags: MessageFlags.Ephemeral }).catch(() => {});
        return;
      }

      // Get config
      const configResult = await ticketService.getConfig(guild.id);
      if (!configResult.success) {
        const errorEmbed = createErrorEmbed({
          title: MESSAGES.ERRORS.NOT_SETUP_FEEDBACK.title,
          description: MESSAGES.ERRORS.NOT_SETUP_FEEDBACK.description
        });
        await interaction.editReply({ embeds: [errorEmbed] }).catch((editError) => {
          logger.error('[TicketHandler] Failed to edit reply for config error', editError);
        });
        return;
      }

      // Validate config
      const configValidation = validationService.validateTicketConfig(
        configResult.data,
        'feedback'
      );
      if (!configValidation.success) {
        const errorEmbed = createErrorEmbed({
          title: MESSAGES.ERRORS.NOT_SETUP_FEEDBACK.title,
          description: MESSAGES.ERRORS.NOT_SETUP_FEEDBACK.description
        });
        await interaction.editReply({ embeds: [errorEmbed] }).catch((editError) => {
          logger.error('[TicketHandler] Failed to edit reply for validation error', editError);
        });
        return;
      }

      // Create ticket
      const result = await ticketService.createTicket({
        guild,
        user,
        type: TICKET_TYPE.FEEDBACK,
        categoryId: configResult.data.feedbackCategoryId
      });

      if (!result.success) {
        const errorMsg = this.#getErrorMessage(result.error);
        const errorEmbed = createErrorEmbed(errorMsg);
        await interaction.editReply({ embeds: [errorEmbed] }).catch((editError) => {
          logger.error('[TicketHandler] Failed to edit reply for ticket creation error', editError);
        });
        return;
      }

      // Send welcome message to channel
      const welcomeEmbed = createInfoEmbed({
        title: MESSAGES.EMBEDS.FEEDBACK_WELCOME.title,
        description: MESSAGES.EMBEDS.FEEDBACK_WELCOME.description,
        fields: MESSAGES.EMBEDS.FEEDBACK_WELCOME.FIELDS,
        footer: MESSAGES.EMBEDS.FEEDBACK_WELCOME.FOOTER
      });
      await result.data.channel.send({ embeds: [welcomeEmbed] }).catch((sendError) => {
        logger.error('[TicketHandler] Failed to send welcome message', sendError);
      });

      // Reply success to user
      const successEmbed = createSuccessEmbed({
        title: MESSAGES.SUCCESS.TICKET_CREATED.title,
        description: MESSAGES.SUCCESS.TICKET_CREATED.description(result.data.ticket.ticketId)
      });
      await interaction.editReply({ embeds: [successEmbed] }).catch((editError) => {
        logger.error('[TicketHandler] Failed to edit reply for success', editError);
      });
    } catch (error) {
      logger.error('[TicketHandler] Error in handleFeedbackButton', error, {
        module: 'TicketHandler',
        function: 'handleFeedbackButton',
        user: interaction.user?.id
      });
      await this.#handleError(interaction, MESSAGES.ERRORS.CANNOT_CREATE_CHANNEL);
    }
  }

  /**
   * Handle list pagination and filter interactions
   * @param {Object} interaction - Discord button interaction
   * @param {string} ticketType - Ticket type ('report' or 'feedback')
   * @returns {Promise<void>}
   */
  async handleListInteraction(interaction, ticketType) {
    try {
      const { customId, user, guild, message } = interaction;

      // Determine ticket type from embed or parameter
      const embedTitle = message.embeds[0]?.title || '';
      const type =
        ticketType || (embedTitle.includes('Báo Cáo') ? TICKET_TYPE.REPORT : TICKET_TYPE.FEEDBACK);

      // Parse customId
      const parts = customId.split('_');
      if (parts.length < 4) return;

      const buttonType = parts[1]; // 'list' or 'filter'
      const actionOrFilter = parts[2];

      let filter = FILTERS.ALL;
      let userId = '';

      if (buttonType === 'filter') {
        filter = actionOrFilter;
        userId = parts[3];
      } else {
        filter = parts[3];
        userId = parts[4];
      }

      // Validate user authorization
      const authValidation = validationService.validateUserAuthorization(user.id, userId);
      if (!authValidation.success) {
        const errorEmbed = createErrorEmbed({
          title: MESSAGES.ERRORS.NOT_AUTHORIZED_COMMAND.title,
          description: MESSAGES.ERRORS.NOT_AUTHORIZED_COMMAND.description
        });
        await interaction.reply({ embeds: [errorEmbed], flags: MessageFlags.Ephemeral });
        return;
      }

      // Determine current page
      let currentPage = 1;

      if (buttonType === 'filter') {
        // Reset to page 1 when filtering
        currentPage = 1;
      } else {
        // Get current page from footer
        const footerText = message.embeds[0]?.footer?.text || '';
        const pageMatch = footerText.match(/Trang (\d+)\//);
        if (pageMatch) {
          currentPage = parseInt(pageMatch[1], 10);
        }

        // Calculate new page
        if (actionOrFilter === 'first') {
          currentPage = 1;
        } else if (actionOrFilter === 'prev') {
          currentPage = Math.max(1, currentPage - 1);
        } else if (actionOrFilter === 'next') {
          currentPage = currentPage + 1;
        }
      }

      // Get ticket list
      const result = await ticketService.getTicketList(guild.id, type, filter, currentPage);

      if (!result.success) {
        const errorMsg = this.#getErrorMessage(result.error);
        const errorEmbed = createErrorEmbed(errorMsg);
        await interaction.update({ embeds: [errorEmbed], components: [] });
        return;
      }

      // Handle 'last' action
      if (buttonType === 'list' && actionOrFilter === 'last') {
        currentPage = result.data.totalPages;
      }

      // Show embed
      await this.#showListEmbed(interaction, {
        type,
        tickets: result.data.tickets,
        currentPage,
        totalPages: result.data.totalPages,
        total: result.data.total,
        filter,
        userId
      });
    } catch (error) {
      logger.error('[TicketHandler] Error in handleListInteraction', error, {
        module: 'TicketHandler',
        function: 'handleListInteraction',
        user: interaction.user?.id
      });
      await this.#handleError(interaction, MESSAGES.ERRORS.CANNOT_UPDATE_LIST);
    }
  }

  /**
   * Show list embed with tickets
   * @private
   */
  async #showListEmbed(
    interaction,
    { type, tickets, currentPage, totalPages, total, filter, userId }
  ) {
    const { ActionRowBuilder, ButtonBuilder, ButtonStyle } = await import('discord.js');

    // Build embed
    const listTitle =
      type === TICKET_TYPE.REPORT
        ? MESSAGES.INFO.LIST_TITLE_REPORT
        : MESSAGES.INFO.LIST_TITLE_FEEDBACK;

    if (tickets.length === 0) {
      const embed = createInfoEmbed({
        title: listTitle,
        description: MESSAGES.WARNINGS.NO_TICKETS_FILTER.description
      });

      const filterRow = this.#createFilterButtons(
        filter,
        userId,
        ButtonBuilder,
        ActionRowBuilder,
        ButtonStyle
      );
      await interaction.update({ embeds: [embed], components: [filterRow] });
      return;
    }

    const embed = createInfoEmbed({
      title: listTitle,
      fields: tickets.map(createTicketListField),
      footer: {
        text: `Trang ${currentPage}/${totalPages} | Tổng: ${total} ticket${
          filter !== FILTERS.ALL ? ` (${getStatusText(filter)})` : ''
        }`
      },
      hasTimestamp: true
    });

    // Create buttons
    const navRow = this.#createNavigationButtons(
      filter,
      userId,
      currentPage,
      totalPages,
      ButtonBuilder,
      ActionRowBuilder,
      ButtonStyle
    );
    const filterRow = this.#createFilterButtons(
      filter,
      userId,
      ButtonBuilder,
      ActionRowBuilder,
      ButtonStyle
    );

    await interaction.update({
      embeds: [embed],
      components: [navRow, filterRow]
    });
  }

  /**
   * Create navigation buttons
   * @private
   */
  #createNavigationButtons(
    filter,
    userId,
    currentPage,
    totalPages,
    ButtonBuilder,
    ActionRowBuilder,
    ButtonStyle
  ) {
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
  #createFilterButtons(currentFilter, userId, ButtonBuilder, ActionRowBuilder, ButtonStyle) {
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

  /**
   * Get error message from error code
   * @private
   */
  #getErrorMessage(errorCode) {
    const errorMap = {
      NOT_FOUND: MESSAGES.ERRORS.NOT_FOUND_CATEGORY,
      NOT_SETUP: MESSAGES.ERRORS.NOT_SETUP,
      PERMISSION_DENIED: MESSAGES.ERRORS.MISSING_PERMISSIONS_CATEGORY,
      SYSTEM_ERROR: MESSAGES.ERRORS.SYSTEM_ERROR
    };

    return errorMap[errorCode] || MESSAGES.ERRORS.SYSTEM_ERROR;
  }

  /**
   * Handle error in interaction
   * @private
   */
  async #handleError(interaction, errorMessage) {
    const errorEmbed = createErrorEmbed(errorMessage);

    try {
      if (interaction.deferred && !interaction.replied) {
        await interaction.editReply({ embeds: [errorEmbed] });
      } else if (!interaction.replied) {
        await interaction.reply({ embeds: [errorEmbed], flags: MessageFlags.Ephemeral });
      } else {
        // Interaction already replied, try followUp
        await interaction.followUp({ embeds: [errorEmbed], flags: MessageFlags.Ephemeral }).catch(() => {});
      }
    } catch (error) {
      logger.error('[TicketHandler] Failed to handle error interaction', error, {
        user: interaction.user?.id,
        deferred: interaction.deferred,
        replied: interaction.replied
      });
    }
  }
}

export const ticketHandler = new TicketHandler();
