/**
 * ConfessionRepository - Data access layer for confessions
 * Singleton pattern
 *
 * Responsibilities:
 * - All database operations for Confession model
 * - CRUD operations
 * - Query optimization
 */

import { Confession } from '../../../database/models/Confession.js';
import { ERROR_CODES } from '../utils/config.js';
import { logger } from '../../../utils/logger.js';

class ConfessionRepository {
  /**
   * Find confession by ID and guild
   * @param {string} guildId - Discord guild ID
   * @param {number} confessionId - Confession ID
   * @param {string|string[]|null} statusFilter - Status filter (optional)
   * @returns {Promise<Object|null>}
   */
  async findById(guildId, confessionId, statusFilter = null) {
    try {
      const query = { guildId, confessionId };

      // Add status filter if provided
      if (statusFilter) {
        if (Array.isArray(statusFilter)) {
          query.status = { $in: statusFilter };
        } else {
          query.status = statusFilter;
        }
      }

      const confession = await Confession.findOne(query).lean();
      return confession;
    } catch (error) {
      logger.error(`[ConfessionRepository] Error finding confession ${confessionId}`, error, {
        module: 'ConfessionRepository',
        function: 'findById',
        guildId,
        confessionId
      });
      return null;
    }
  }

  /**
   * Find confessions with pagination
   * @param {Object} query - MongoDB query object
   * @param {number} skip - Number of documents to skip
   * @param {number} limit - Number of documents to return
   * @returns {Promise<{success: boolean, data?: Array, error?: string}>}
   */
  async findWithPagination(query, skip, limit) {
    try {
      const confessions = await Confession.find(query)
        .sort({ confessionId: -1 }) // Newest first
        .skip(skip)
        .limit(limit)
        .lean();

      return { success: true, data: confessions };
    } catch (error) {
      logger.error('[ConfessionRepository] Error finding confessions', error, {
        module: 'ConfessionRepository',
        function: 'findWithPagination'
      });
      return { success: false, error: ERROR_CODES.OPERATION_FAILED };
    }
  }

  /**
   * Count confessions matching query
   * @param {Object} query - MongoDB query object
   * @returns {Promise<number>}
   */
  async count(query) {
    try {
      const count = await Confession.countDocuments(query);
      return count;
    } catch (error) {
      logger.error('[ConfessionRepository] Error counting confessions', error, {
        module: 'ConfessionRepository',
        function: 'count'
      });
      return 0;
    }
  }

  /**
   * Create new confession
   * @param {Object} data - Confession data
   * @returns {Promise<{success: boolean, data?: Object, error?: string}>}
   */
  async create(data) {
    try {
      const confession = new Confession(data);
      const saved = await confession.save();
      return { success: true, data: saved.toObject() };
    } catch (error) {
      logger.error('[ConfessionRepository] Error creating confession', error, {
        module: 'ConfessionRepository',
        function: 'create',
        guildId: data.guildId,
        userId: data.userId
      });
      return { success: false, error: ERROR_CODES.CANNOT_SUBMIT };
    }
  }

  /**
   * Update confession
   * @param {string} guildId - Discord guild ID
   * @param {number} confessionId - Confession ID
   * @param {Object} updates - Update data
   * @returns {Promise<{success: boolean, data?: Object, error?: string}>}
   */
  async update(guildId, confessionId, updates) {
    try {
      const confession = await Confession.findOneAndUpdate(
        { guildId, confessionId },
        { $set: updates },
        { new: true }
      ).lean();

      if (!confession) {
        return { success: false, error: ERROR_CODES.NOT_FOUND };
      }

      return { success: true, data: confession };
    } catch (error) {
      logger.error('[ConfessionRepository] Error updating confession', error, {
        module: 'ConfessionRepository',
        function: 'update',
        guildId,
        confessionId
      });
      return { success: false, error: ERROR_CODES.OPERATION_FAILED };
    }
  }

  /**
   * Delete confession
   * @param {string} guildId - Discord guild ID
   * @param {number} confessionId - Confession ID
   * @returns {Promise<{success: boolean, error?: string}>}
   */
  async delete(guildId, confessionId) {
    try {
      await Confession.deleteOne({ guildId, confessionId });
      return { success: true };
    } catch (error) {
      logger.error('[ConfessionRepository] Error deleting confession', error, {
        module: 'ConfessionRepository',
        function: 'delete',
        guildId,
        confessionId
      });
      return { success: false, error: ERROR_CODES.CANNOT_DELETE };
    }
  }

  /**
   * Get next available confession ID for guild
   * @param {string} guildId - Discord guild ID
   * @returns {Promise<number>}
   */
  async getNextConfessionId(guildId) {
    try {
      const lastConfession = await Confession.findOne({ guildId })
        .sort({ confessionId: -1 })
        .limit(1)
        .lean();

      return lastConfession ? lastConfession.confessionId + 1 : 1;
    } catch (error) {
      logger.error('[ConfessionRepository] Error getting next confession ID', error, {
        module: 'ConfessionRepository',
        function: 'getNextConfessionId',
        guildId
      });
      return 1;
    }
  }
}

export const confessionRepository = new ConfessionRepository();

