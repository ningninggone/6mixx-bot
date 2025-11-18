/**
 * TicketRepository - Data access layer for tickets
 * Singleton pattern
 *
 * Responsibilities:
 * - All database operations for tickets
 * - CRUD operations
 * - Query optimization with caching
 */

import { Ticket } from '../../../database/models/Ticket.js';
import { cacheRepository } from './CacheRepository.js';
import { logger } from '../../../utils/logger.js';

class TicketRepository {
  /**
   * Find ticket by ID
   * @param {string} guildId - Guild ID
   * @param {number} ticketId - Ticket ID
   * @returns {Promise<Object|null>}
   */
  async findById(guildId, ticketId) {
    try {
      const ticket = await Ticket.findOne({ guildId, ticketId }).lean();
      return ticket;
    } catch (error) {
      logger.error(`[TicketRepository] Error finding ticket ${ticketId}`, error, {
        module: 'TicketRepository',
        function: 'findById',
        ticketId
      });
      return null;
    }
  }

  /**
   * Find ticket by channel ID
   * @param {string} channelId - Discord channel ID
   * @returns {Promise<Object|null>}
   */
  async findByChannelId(channelId) {
    try {
      const ticket = await Ticket.findOne({ channelId }).lean();
      return ticket;
    } catch (error) {
      logger.error(`[TicketRepository] Error finding ticket by channel ${channelId}`, error, {
        module: 'TicketRepository',
        function: 'findByChannelId',
        channelId
      });
      return null;
    }
  }

  /**
   * Get next ticket ID for guild
   * @param {string} guildId - Guild ID
   * @returns {Promise<number>}
   */
  async getNextTicketId(guildId) {
    try {
      const lastTicket = await Ticket.findOne({ guildId })
        .sort({ ticketId: -1 })
        .select('ticketId')
        .lean();

      return lastTicket ? lastTicket.ticketId + 1 : 1;
    } catch (error) {
      logger.error('[TicketRepository] Error getting next ticket ID', error, {
        module: 'TicketRepository',
        function: 'getNextTicketId'
      });
      return 1;
    }
  }

  /**
   * Create new ticket
   * @param {Object} data - Ticket data
   * @returns {Promise<{success: boolean, data?: Object, error?: string}>}
   */
  async create(data) {
    try {
      const ticket = new Ticket(data);
      const saved = await ticket.save();
      return { success: true, data: saved.toObject() };
    } catch (error) {
      logger.error('[TicketRepository] Error creating ticket', error, {
        module: 'TicketRepository',
        function: 'create',
        userId: data.authorId
      });
      return { success: false, error: 'CREATE_FAILED' };
    }
  }

  /**
   * Update ticket
   * @param {string} channelId - Channel ID
   * @param {Object} updates - Update data
   * @returns {Promise<{success: boolean, data?: Object, error?: string}>}
   */
  async update(channelId, updates) {
    try {
      const ticket = await Ticket.findOneAndUpdate(
        { channelId },
        { $set: updates },
        { new: true }
      ).lean();

      if (!ticket) {
        return { success: false, error: 'NOT_FOUND' };
      }

      return { success: true, data: ticket };
    } catch (error) {
      logger.error('[TicketRepository] Error updating ticket', error, {
        module: 'TicketRepository',
        function: 'update',
        channelId
      });
      return { success: false, error: 'UPDATE_FAILED' };
    }
  }

  /**
   * Find tickets with pagination and filter
   * @param {Object} query - MongoDB query
   * @param {number} skip - Skip count
   * @param {number} limit - Limit count
   * @returns {Promise<{success: boolean, data?: Array, error?: string}>}
   */
  async findWithPagination(query, skip, limit) {
    try {
      const tickets = await Ticket.find(query)
        .sort({ ticketId: -1 })
        .skip(skip)
        .limit(limit)
        .lean();

      return { success: true, data: tickets };
    } catch (error) {
      logger.error('[TicketRepository] Error finding tickets with pagination', error, {
        module: 'TicketRepository',
        function: 'findWithPagination'
      });
      return { success: false, error: 'QUERY_FAILED' };
    }
  }

  /**
   * Count tickets matching query
   * @param {Object} query - MongoDB query
   * @returns {Promise<number>}
   */
  async count(query) {
    try {
      return await Ticket.countDocuments(query);
    } catch (error) {
      logger.error('[TicketRepository] Error counting tickets', error, {
        module: 'TicketRepository',
        function: 'count'
      });
      return 0;
    }
  }

  /**
   * Get or load ticket from cache
   * @param {string} channelId - Channel ID
   * @returns {Promise<Object|null>}
   */
  async getOrLoadFromCache(channelId) {
    // Check cache first
    const cacheKey = `ticket:${channelId}`;
    let ticket = cacheRepository.get(cacheKey);
    if (ticket) return ticket;

    // Load from DB
    ticket = await this.findByChannelId(channelId);
    if (ticket) {
      cacheRepository.set(cacheKey, ticket);
    }
    return ticket;
  }

  /**
   * Invalidate ticket cache
   * @param {string} channelId - Channel ID
   */
  invalidateCache(channelId) {
    const cacheKey = `ticket:${channelId}`;
    cacheRepository.delete(cacheKey);
  }
}

export const ticketRepository = new TicketRepository();

