/**
 * ConfessionService - Core business logic for confession system
 * Singleton pattern
 *
 * Responsibilities:
 * - Business logic orchestration
 * - Coordinate between repositories
 * - Return Result objects
 */

import { confessionRepository, guildRepository } from '../repositories/index.js';
import { validationService } from './ValidationService.js';
import { ERROR_CODES, STATUS, LIMITS } from '../utils/config.js';
import { buildConfessionQuery } from '../utils/helpers.js';
import { logger } from '../../../utils/logger.js';

class ConfessionService {
  /**
   * Get confession by ID
   * @param {string} guildId - Discord guild ID
   * @param {number} confessionId - Confession ID
   * @param {string|string[]|null} statusFilter - Status filter (optional)
   * @returns {Promise<{success: boolean, data?: Object, error?: string}>}
   */
  async getConfessionById(guildId, confessionId, statusFilter = null) {
    try {
      // Validate confession ID
      const validation = validationService.validateConfessionId(confessionId);
      if (!validation.success) {
        return validation;
      }

      const confession = await confessionRepository.findById(guildId, confessionId, statusFilter);

      if (!confession) {
        return { success: false, error: ERROR_CODES.NOT_FOUND };
      }

      return { success: true, data: confession };
    } catch (error) {
      logger.error('[ConfessionService] Error getting confession', error, {
        module: 'ConfessionService',
        function: 'getConfessionById',
        confessionId
      });
      return { success: false, error: ERROR_CODES.OPERATION_FAILED };
    }
  }

  /**
   * Get confessions list with pagination
   * @param {string} guildId - Discord guild ID
   * @param {number} page - Page number
   * @param {string} filter - Filter type
   * @returns {Promise<{success: boolean, data?: Object, error?: string}>}
   */
  async getConfessionsList(guildId, page, filter) {
    try {
      // Validate page
      const pageValidation = validationService.validatePageNumber(page);
      if (!pageValidation.success) {
        return pageValidation;
      }

      // Build query
      const query = buildConfessionQuery(guildId, filter);

      // Count total
      const total = await confessionRepository.count(query);
      const totalPages = Math.ceil(total / LIMITS.ITEMS_PER_PAGE);

      if (total === 0) {
        return {
          success: true,
          data: {
            confessions: [],
            currentPage: 1,
            totalPages: 0,
            total: 0
          }
        };
      }

      // Validate page exists
      if (page > totalPages) {
        return {
          success: false,
          error: ERROR_CODES.INVALID_PAGE,
          details: { totalPages }
        };
      }

      // Query confessions with pagination
      const skip = (page - 1) * LIMITS.ITEMS_PER_PAGE;
      const result = await confessionRepository.findWithPagination(
        query,
        skip,
        LIMITS.ITEMS_PER_PAGE
      );

      if (!result.success) {
        return result;
      }

      return {
        success: true,
        data: {
          confessions: result.data,
          currentPage: page,
          totalPages,
          total,
          filter
        }
      };
    } catch (error) {
      logger.error('[ConfessionService] Error getting confessions list', error, {
        module: 'ConfessionService',
        function: 'getConfessionsList',
        page,
        filter
      });
      return { success: false, error: ERROR_CODES.OPERATION_FAILED };
    }
  }

  /**
   * Create new confession
   * @param {Object} confessionData - Confession data
   * @returns {Promise<{success: boolean, data?: Object, error?: string}>}
   */
  async createConfession(confessionData) {
    try {
      // Validate content
      const contentValidation = validationService.validateContent(confessionData.content);
      if (!contentValidation.success) {
        return contentValidation;
      }

      // Get next confession ID
      const confessionId = await confessionRepository.getNextConfessionId(confessionData.guildId);

      // Create confession
      const data = {
        ...confessionData,
        confessionId,
        status: STATUS.PENDING
      };

      const result = await confessionRepository.create(data);

      if (result.success) {
        logger.info(`Confession #${confessionId} được tạo bởi ${confessionData.userId}`, {
          module: 'ConfessionService',
          function: 'createConfession',
          confessionId,
          userId: confessionData.userId
        });
      }

      return result;
    } catch (error) {
      logger.error('[ConfessionService] Error creating confession', error, {
        module: 'ConfessionService',
        function: 'createConfession',
        userId: confessionData.userId
      });
      return { success: false, error: ERROR_CODES.CANNOT_SUBMIT };
    }
  }

  /**
   * Approve confession
   * @param {string} guildId - Discord guild ID
   * @param {number} confessionId - Confession ID
   * @param {Object} approvalData - Approval data (threadId, threadMessageId, approvedBy)
   * @returns {Promise<{success: boolean, data?: Object, error?: string}>}
   */
  async approveConfession(guildId, confessionId, approvalData) {
    try {
      // Find confession
      const confessionResult = await this.getConfessionById(guildId, confessionId, STATUS.PENDING);
      if (!confessionResult.success) {
        return confessionResult;
      }

      // Update confession
      const updates = {
        status: STATUS.APPROVED,
        threadId: approvalData.threadId,
        threadMessageId: approvalData.threadMessageId,
        approvedBy: approvalData.approvedBy,
        approvedAt: new Date()
      };

      const result = await confessionRepository.update(guildId, confessionId, updates);

      if (result.success) {
        logger.info(`Confession #${confessionId} được approve bởi ${approvalData.approvedBy}`, {
          module: 'ConfessionService',
          function: 'approveConfession',
          confessionId,
          approvedBy: approvalData.approvedBy
        });
      }

      return result;
    } catch (error) {
      logger.error('[ConfessionService] Error approving confession', error, {
        module: 'ConfessionService',
        function: 'approveConfession',
        confessionId,
        approvedBy: approvalData.approvedBy
      });
      return { success: false, error: ERROR_CODES.CANNOT_APPROVE };
    }
  }

  /**
   * Reject confession
   * @param {string} guildId - Discord guild ID
   * @param {number} confessionId - Confession ID
   * @returns {Promise<{success: boolean, data?: Object, error?: string}>}
   */
  async rejectConfession(guildId, confessionId) {
    try {
      // Find confession
      const confessionResult = await this.getConfessionById(guildId, confessionId, STATUS.PENDING);
      if (!confessionResult.success) {
        return confessionResult;
      }

      // Update status
      const result = await confessionRepository.update(guildId, confessionId, {
        status: STATUS.REJECTED
      });

      if (result.success) {
        logger.info(`Confession #${confessionId} bị reject`, {
          module: 'ConfessionService',
          function: 'rejectConfession',
          confessionId
        });
      }

      return result;
    } catch (error) {
      logger.error('[ConfessionService] Error rejecting confession', error, {
        module: 'ConfessionService',
        function: 'rejectConfession',
        confessionId
      });
      return { success: false, error: ERROR_CODES.CANNOT_REJECT };
    }
  }

  /**
   * Delete confession
   * @param {string} guildId - Discord guild ID
   * @param {number} confessionId - Confession ID
   * @returns {Promise<{success: boolean, data?: Object, error?: string}>}
   */
  async deleteConfession(guildId, confessionId) {
    try {
      // Find confession first to get data for cleanup
      const confessionResult = await this.getConfessionById(guildId, confessionId);
      if (!confessionResult.success) {
        return confessionResult;
      }

      // Delete from database
      const result = await confessionRepository.delete(guildId, confessionId);

      if (result.success) {
        result.data = confessionResult.data; // Return confession data for cleanup
      }

      return result;
    } catch (error) {
      logger.error('[ConfessionService] Error deleting confession', error, {
        module: 'ConfessionService',
        function: 'deleteConfession',
        confessionId
      });
      return { success: false, error: ERROR_CODES.CANNOT_DELETE };
    }
  }

  /**
   * Update confession approval message ID
   * @param {string} guildId - Discord guild ID
   * @param {number} confessionId - Confession ID
   * @param {string} approvalMessageId - Approval message ID
   * @returns {Promise<{success: boolean, error?: string}>}
   */
  async updateApprovalMessageId(guildId, confessionId, approvalMessageId) {
    try {
      const result = await confessionRepository.update(guildId, confessionId, {
        approvalMessageId
      });
      return result;
    } catch (error) {
      logger.error('[ConfessionService] Error updating approval message ID', error, {
        module: 'ConfessionService',
        function: 'updateApprovalMessageId',
        confessionId
      });
      return { success: false, error: ERROR_CODES.OPERATION_FAILED };
    }
  }

  /**
   * Get confession config
   * @param {string} guildId - Discord guild ID
   * @returns {Promise<{success: boolean, data?: Object, error?: string}>}
   */
  async getConfessionConfig(guildId) {
    try {
      const config = await guildRepository.getConfessionConfig(guildId);

      // Validate config
      const validation = validationService.validateConfig(config);
      if (!validation.success) {
        return validation;
      }

      return { success: true, data: config };
    } catch (error) {
      logger.error('[ConfessionService] Error getting confession config', error, {
        module: 'ConfessionService',
        function: 'getConfessionConfig'
      });
      return { success: false, error: ERROR_CODES.NOT_SETUP };
    }
  }

  /**
   * Save confession config
   * @param {string} guildId - Discord guild ID
   * @param {Object} config - Confession config
   * @returns {Promise<{success: boolean, data?: Object, error?: string}>}
   */
  async saveConfessionConfig(guildId, config) {
    try {
      const result = await guildRepository.saveConfessionConfig(guildId, config);
      return result;
    } catch (error) {
      logger.error('[ConfessionService] Error saving confession config', error, {
        module: 'ConfessionService',
        function: 'saveConfessionConfig'
      });
      return { success: false, error: ERROR_CODES.OPERATION_FAILED };
    }
  }
}

export const confessionService = new ConfessionService();

