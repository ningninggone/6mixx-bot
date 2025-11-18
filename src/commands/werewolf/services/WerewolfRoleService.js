import { assignRoles, getRoleInfo, formatRoleList, getRoleDistribution } from '../../../database/data/werewolf.js';
import { WEREWOLF_CONFIG } from '../utils/config.js';
import { logger } from '../../../utils/logger.js';

/**
 * WerewolfRoleService - Role assignment and role management
 * Singleton pattern
 *
 * Responsibilities:
 * - Role assignment logic
 * - Role information retrieval
 * - Role-related validations
 */
class WerewolfRoleService {
  /**
   * Assign roles for game
   * @param {number} playerCount - Number of players
   * @returns {Promise<{success: boolean, data?: Array<string>, error?: string}>}
   */
  async assignRolesForGame(playerCount) {
    try {
      if (playerCount < WEREWOLF_CONFIG.MIN_PLAYERS || playerCount > WEREWOLF_CONFIG.MAX_PLAYERS) {
        return {
          success: false,
          error: 'INVALID_PLAYER_COUNT',
          details: {
            min: WEREWOLF_CONFIG.MIN_PLAYERS,
            max: WEREWOLF_CONFIG.MAX_PLAYERS,
            actual: playerCount
          }
        };
      }

      const roles = assignRoles(playerCount);
      return { success: true, data: roles };
    } catch (error) {
      logger.error('[WerewolfRoleService] Error assigning roles', error, {
        module: 'WerewolfRoleService',
        function: 'assignRolesForGame',
        playerCount
      });
      return { success: false, error: 'ROLE_ASSIGNMENT_FAILED' };
    }
  }

  /**
   * Get role distribution for player count
   * @param {number} playerCount - Number of players
   * @returns {Promise<{success: boolean, data?: Object, error?: string}>}
   */
  async getRoleDistribution(playerCount) {
    try {
      const distribution = getRoleDistribution(playerCount);

      if (!distribution) {
        return {
          success: false,
          error: 'INVALID_PLAYER_COUNT',
          details: {
            min: WEREWOLF_CONFIG.MIN_PLAYERS,
            max: WEREWOLF_CONFIG.MAX_PLAYERS,
            actual: playerCount
          }
        };
      }

      return { success: true, data: distribution };
    } catch (error) {
      logger.error('[WerewolfRoleService] Error getting role distribution', error, {
        module: 'WerewolfRoleService',
        function: 'getRoleDistribution',
        playerCount
      });
      return { success: false, error: 'DISTRIBUTION_FAILED' };
    }
  }

  /**
   * Get role info by ID
   * @param {string} roleId - Role ID
   * @returns {Promise<{success: boolean, data?: Object, error?: string}>}
   */
  async getRoleInfo(roleId) {
    try {
      const roleInfo = getRoleInfo(roleId);

      if (!roleInfo) {
        return { success: false, error: 'ROLE_NOT_FOUND' };
      }

      return { success: true, data: roleInfo };
    } catch (error) {
      logger.error('[WerewolfRoleService] Error getting role info', error, {
        module: 'WerewolfRoleService',
        function: 'getRoleInfo',
        roleId
      });
      return { success: false, error: 'ROLE_INFO_FAILED' };
    }
  }

  /**
   * Format role list for display
   * @param {number} playerCount - Number of players
   * @returns {Promise<{success: boolean, data?: string, error?: string}>}
   */
  async formatRoleListForDisplay(playerCount) {
    try {
      const formattedList = formatRoleList(playerCount);
      return { success: true, data: formattedList };
    } catch (error) {
      logger.error('[WerewolfRoleService] Error formatting role list', error, {
        module: 'WerewolfRoleService',
        function: 'formatRoleListForDisplay',
        playerCount
      });
      return { success: false, error: 'FORMAT_FAILED' };
    }
  }

  /**
   * Check if role is wolf role
   * @param {string} roleId - Role ID to check
   * @returns {boolean}
   */
  isWolfRole(roleId) {
    return [
      WEREWOLF_CONFIG.ROLES.WEREWOLF,
      WEREWOLF_CONFIG.ROLES.SLEEP_WOLF,
      WEREWOLF_CONFIG.ROLES.CURSE_WOLF
    ].includes(roleId);
  }

  /**
   * Check if role has night action
   * @param {string} roleId - Role ID to check
   * @returns {Promise<{success: boolean, data?: boolean, error?: string}>}
   */
  async hasNightAction(roleId) {
    try {
      const roleInfoResult = await this.getRoleInfo(roleId);
      if (!roleInfoResult.success) {
        return roleInfoResult;
      }

      const hasAction = roleInfoResult.data.hasNightAction || false;
      return { success: true, data: hasAction };
    } catch (error) {
      logger.error('[WerewolfRoleService] Error checking night action', error, {
        module: 'WerewolfRoleService',
        function: 'hasNightAction',
        roleId
      });
      return { success: false, error: 'NIGHT_ACTION_CHECK_FAILED' };
    }
  }

  /**
   * Get role display name
   * @param {string} roleId - Role ID
   * @returns {Promise<{success: boolean, data?: string, error?: string}>}
   */
  async getRoleDisplayName(roleId) {
    try {
      const roleInfoResult = await this.getRoleInfo(roleId);
      if (!roleInfoResult.success) {
        return roleInfoResult;
      }

      const displayName = roleInfoResult.data.name || 'Không xác định';
      return { success: true, data: displayName };
    } catch (error) {
      logger.error('[WerewolfRoleService] Error getting role display name', error, {
        module: 'WerewolfRoleService',
        function: 'getRoleDisplayName',
        roleId
      });
      return { success: false, error: 'DISPLAY_NAME_FAILED' };
    }
  }

  /**
   * Get role description
   * @param {string} roleId - Role ID
   * @returns {Promise<{success: boolean, data?: string, error?: string}>}
   */
  async getRoleDescription(roleId) {
    try {
      const roleInfoResult = await this.getRoleInfo(roleId);
      if (!roleInfoResult.success) {
        return roleInfoResult;
      }

      const description = roleInfoResult.data.description || 'Không có mô tả';
      return { success: true, data: description };
    } catch (error) {
      logger.error('[WerewolfRoleService] Error getting role description', error, {
        module: 'WerewolfRoleService',
        function: 'getRoleDescription',
        roleId
      });
      return { success: false, error: 'DESCRIPTION_FAILED' };
    }
  }

  /**
   * Validate role assignment
   * @param {Array<string>} roles - Array of role IDs
   * @param {number} playerCount - Expected player count
   * @returns {Promise<{success: boolean, error?: string}>}
   */
  async validateRoleAssignment(roles, playerCount) {
    try {
      if (roles.length !== playerCount) {
        return {
          success: false,
          error: 'ROLE_COUNT_MISMATCH',
          details: {
            expected: playerCount,
            actual: roles.length
          }
        };
      }

      // Get expected distribution
      const distributionResult = await this.getRoleDistribution(playerCount);
      if (!distributionResult.success) {
        return distributionResult;
      }

      const expectedDistribution = distributionResult.data;

      // Count actual roles
      const actualDistribution = {};
      roles.forEach(roleId => {
        actualDistribution[roleId] = (actualDistribution[roleId] || 0) + 1;
      });

      // Validate distribution matches
      for (const [roleId, expectedCount] of Object.entries(expectedDistribution)) {
        const actualCount = actualDistribution[roleId] || 0;
        if (actualCount !== expectedCount) {
          return {
            success: false,
            error: 'ROLE_DISTRIBUTION_MISMATCH',
            details: {
              roleId,
              expected: expectedCount,
              actual: actualCount
            }
          };
        }
      }

      return { success: true };
    } catch (error) {
      logger.error('[WerewolfRoleService] Error validating role assignment', error, {
        module: 'WerewolfRoleService',
        function: 'validateRoleAssignment',
        playerCount
      });
      return { success: false, error: 'VALIDATION_FAILED' };
    }
  }

  /**
   * Get all available roles
   * @returns {Promise<{success: boolean, data?: Array<Object>, error?: string}>}
   */
  async getAllRoles() {
    try {
      // Import WEREWOLF_ROLES from data file
      const { WEREWOLF_ROLES } = await import('../../../database/data/werewolf.js');
      const roles = Object.values(WEREWOLF_ROLES);
      return { success: true, data: roles };
    } catch (error) {
      logger.error('[WerewolfRoleService] Error getting all roles', error, {
        module: 'WerewolfRoleService',
        function: 'getAllRoles'
      });
      return { success: false, error: 'GET_ROLES_FAILED' };
    }
  }

  /**
   * Get wolf roles
   * @returns {Array<string>} Array of wolf role IDs
   */
  getWolfRoleIds() {
    return [
      WEREWOLF_CONFIG.ROLES.WEREWOLF,
      WEREWOLF_CONFIG.ROLES.SLEEP_WOLF,
      WEREWOLF_CONFIG.ROLES.CURSE_WOLF
    ];
  }

  /**
   * Get villager roles
   * @returns {Array<string>} Array of villager role IDs
   */
  getVillagerRoleIds() {
    return [
      WEREWOLF_CONFIG.ROLES.VILLAGER,
      WEREWOLF_CONFIG.ROLES.SEER,
      WEREWOLF_CONFIG.ROLES.GUARD,
      WEREWOLF_CONFIG.ROLES.WITCH,
      WEREWOLF_CONFIG.ROLES.HUNTER,
      WEREWOLF_CONFIG.ROLES.MAYOR
    ];
  }

  /**
   * Check if role is special role (has night action)
   * @param {string} roleId - Role ID
   * @returns {Promise<{success: boolean, data?: boolean, error?: string}>}
   */
  async isSpecialRole(roleId) {
    return await this.hasNightAction(roleId);
  }

  /**
   * Get role emoji
   * @param {string} roleId - Role ID
   * @returns {Promise<{success: boolean, data?: string, error?: string}>}
   */
  async getRoleEmoji(roleId) {
    try {
      const roleInfoResult = await this.getRoleInfo(roleId);
      if (!roleInfoResult.success) {
        return roleInfoResult;
      }

      const emoji = roleInfoResult.data.emoji || '❓';
      return { success: true, data: emoji };
    } catch (error) {
      logger.error('[WerewolfRoleService] Error getting role emoji', error, {
        module: 'WerewolfRoleService',
        function: 'getRoleEmoji',
        roleId
      });
      return { success: false, error: 'EMOJI_FAILED' };
    }
  }
}

export const werewolfRoleService = new WerewolfRoleService();
