/**
 * TicketService - Core business logic for tickets
 * Singleton pattern
 *
 * Responsibilities:
 * - Orchestrate ticket operations
 * - Coordinate between repositories
 * - Return Result objects
 * - Handle business rules
 */

import { ChannelType, PermissionFlagsBits } from 'discord.js';
import { ticketRepository } from '../repositories/index.js';
import { validationService } from './ValidationService.js';
import { getCachedGuild, invalidateGuildCache } from '../../../utils/cacheManager.js';
import { Guild } from '../../../database/models/Guild.js';
import { TICKET_STATUS, ERROR_CODES, VALIDATION } from '../utils/constants.js';
import { buildTicketQuery } from '../utils/helpers.js';
import { logger } from '../../../utils/logger.js';

class TicketService {
  /**
   * Get ticket configuration for guild
   * @param {string} guildId - Guild ID
   * @returns {Promise<{success: boolean, data?: Object, error?: string}>}
   */
  async getConfig(guildId) {
    try {
      const guild = await getCachedGuild(guildId);
      const config = guild?.ticketConfig || null;

      if (!config) {
        return { success: false, error: ERROR_CODES.NOT_SETUP };
      }

      return { success: true, data: config };
    } catch (error) {
      logger.error('[TicketService] Error getting config', error, {
        module: 'TicketService',
        function: 'getConfig'
      });
      return { success: false, error: ERROR_CODES.SYSTEM_ERROR };
    }
  }

  /**
   * Setup ticket system configuration
   * @param {string} guildId - Guild ID
   * @param {string} channelId - Channel ID
   * @param {string} categoryId - Category ID
   * @param {string} type - Type ('report' or 'feedback')
   * @returns {Promise<{success: boolean, data?: Object, error?: string}>}
   */
  async setupConfig(guildId, channelId, categoryId, type) {
    try {
      let guild = await Guild.findOne({ guildId });

      const configUpdate = {};
      if (type === 'report') {
        configUpdate.reportChannelId = channelId;
        configUpdate.reportCategoryId = categoryId;
      } else {
        configUpdate.feedbackChannelId = channelId;
        configUpdate.feedbackCategoryId = categoryId;
      }

      if (!guild) {
        guild = new Guild({
          guildId,
          ticketConfig: configUpdate
        });
        await guild.save();
      } else {
        if (!guild.ticketConfig) {
          guild.ticketConfig = {};
        }
        Object.assign(guild.ticketConfig, configUpdate);
        await guild.save();
      }

      // Invalidate cache
      invalidateGuildCache(guildId);

      return { success: true, data: guild.ticketConfig };
    } catch (error) {
      logger.error('[TicketService] Error setting up config', error, {
        module: 'TicketService',
        function: 'setupConfig',
        type
      });
      return { success: false, error: ERROR_CODES.SYSTEM_ERROR };
    }
  }

  /**
   * Create ticket channel and record
   * @param {Object} params - Creation parameters
   * @param {Object} params.guild - Discord guild
   * @param {Object} params.user - Discord user
   * @param {string} params.type - Ticket type
   * @param {string} params.categoryId - Category ID
   * @returns {Promise<{success: boolean, data?: Object, error?: string}>}
   */
  async createTicket({ guild, user, type, categoryId }) {
    try {
      // Get category
      const category = await guild.channels.fetch(categoryId).catch(() => null);
      const categoryValidation = validationService.validateCategory(category);
      if (!categoryValidation.success) {
        return categoryValidation;
      }

      // Validate bot permissions
      const botMember = await guild.members.fetch(guild.client.user.id);
      const permValidation = validationService.validateCategoryPermissions(category, botMember);
      if (!permValidation.success) {
        return permValidation;
      }

      // Get next ticket ID
      const ticketId = await ticketRepository.getNextTicketId(guild.id);

      // Create channel
      const ticketChannel = await guild.channels.create({
        name: `ticket-${ticketId}`,
        type: ChannelType.GuildText,
        parent: category.id,
        permissionOverwrites: [
          {
            id: guild.id, // @everyone - deny view
            deny: [PermissionFlagsBits.ViewChannel]
          },
          {
            id: user.id, // Ticket author - allow view
            allow: [
              PermissionFlagsBits.ViewChannel,
              PermissionFlagsBits.SendMessages,
              PermissionFlagsBits.ReadMessageHistory
            ]
          }
        ]
      });

      // Create ticket record
      const ticketData = {
        ticketId,
        guildId: guild.id,
        authorId: user.id,
        authorName: `<@${user.id}>`,
        type,
        channelId: ticketChannel.id,
        status: TICKET_STATUS.OPEN
      };

      const result = await ticketRepository.create(ticketData);
      if (!result.success) {
        // Rollback: delete channel if ticket creation failed
        await ticketChannel.delete().catch(() => {});
        return result;
      }

      logger.info(`Ticket ${ticketId} được tạo bởi ${user.id} (type: ${type})`, {
        module: 'TicketService',
        function: 'createTicket',
        ticketId,
        userId: user.id,
        type,
        channelId: ticketChannel.id
      });

      return {
        success: true,
        data: {
          ticket: result.data,
          channel: ticketChannel
        }
      };
    } catch (error) {
      logger.error('[TicketService] Error creating ticket', error, {
        module: 'TicketService',
        function: 'createTicket',
        userId: user?.id,
        type
      });
      return { success: false, error: ERROR_CODES.SYSTEM_ERROR };
    }
  }

  /**
   * Close ticket
   * @param {string} channelId - Channel ID
   * @param {string} closedBy - User ID who closed
   * @param {string} note - Optional note
   * @returns {Promise<{success: boolean, data?: Object, error?: string}>}
   */
  async closeTicket(channelId, closedBy, note = null) {
    try {
      // Get ticket
      const ticket = await ticketRepository.findByChannelId(channelId);
      if (!ticket) {
        return { success: false, error: ERROR_CODES.NOT_FOUND };
      }

      // Validate status
      const statusValidation = validationService.validateTicketStatus(ticket, TICKET_STATUS.OPEN);
      if (!statusValidation.success) {
        return statusValidation;
      }

      // Update ticket
      const updates = {
        status: TICKET_STATUS.CLOSED,
        closedAt: new Date(),
        closedBy,
        note
      };

      const result = await ticketRepository.update(channelId, updates);
      if (!result.success) {
        return result;
      }

      // Invalidate cache
      ticketRepository.invalidateCache(channelId);

      logger.info(`Ticket ${ticket.ticketId} được đóng bởi ${closedBy}`, {
        module: 'TicketService',
        function: 'closeTicket',
        ticketId: ticket.ticketId,
        channelId,
        closedBy
      });

      return { success: true, data: result.data };
    } catch (error) {
      logger.error('[TicketService] Error closing ticket', error, {
        module: 'TicketService',
        function: 'closeTicket',
        channelId,
        closedBy
      });
      return { success: false, error: ERROR_CODES.SYSTEM_ERROR };
    }
  }

  /**
   * Get ticket list with pagination
   * @param {string} guildId - Guild ID
   * @param {string} type - Ticket type
   * @param {string} filter - Status filter
   * @param {number} page - Page number
   * @returns {Promise<{success: boolean, data?: Object, error?: string}>}
   */
  async getTicketList(guildId, type, filter, page) {
    try {
      // Build query
      const query = buildTicketQuery(guildId, type, filter);

      // Count total
      const total = await ticketRepository.count(query);
      const totalPages = Math.ceil(total / VALIDATION.ITEMS_PER_PAGE);

      // Validate page
      const pageValidation = validationService.validatePage(page, totalPages);
      if (!pageValidation.success && total > 0) {
        return pageValidation;
      }

      if (total === 0) {
        return {
          success: true,
          data: {
            tickets: [],
            total: 0,
            totalPages: 0,
            currentPage: page
          }
        };
      }

      // Get tickets
      const skip = (page - 1) * VALIDATION.ITEMS_PER_PAGE;
      const result = await ticketRepository.findWithPagination(
        query,
        skip,
        VALIDATION.ITEMS_PER_PAGE
      );

      if (!result.success) {
        return result;
      }

      return {
        success: true,
        data: {
          tickets: result.data,
          total,
          totalPages,
          currentPage: page
        }
      };
    } catch (error) {
      logger.error('[TicketService] Error getting ticket list', error, {
        module: 'TicketService',
        function: 'getTicketList',
        type,
        filter,
        page
      });
      return { success: false, error: ERROR_CODES.SYSTEM_ERROR };
    }
  }

  /**
   * Validate ticket channel location
   * @param {Object} channel - Discord channel
   * @param {Object} config - Ticket config
   * @returns {{success: boolean, error?: string}}
   */
  validateTicketChannel(channel, config) {
    const categoryId = channel.parentId;
    const isReportCategory = categoryId && categoryId === config.reportCategoryId;
    const isFeedbackCategory = categoryId && categoryId === config.feedbackCategoryId;

    if (!isReportCategory && !isFeedbackCategory) {
      return { success: false, error: ERROR_CODES.NOT_FOUND };
    }

    return { success: true };
  }
}

export const ticketService = new TicketService();
