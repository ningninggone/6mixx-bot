/**
 * Help Permission Helper
 * Helper functions to check permissions for help commands
 */

import {
  hasAdministratorPermission,
  hasManageWebhooksPermission
} from './checkPermissions.js';

/**
 * Mapping command names to their required permissions
 * Format: 'commandName': permissionCheckFunction
 */
const COMMAND_PERMISSIONS = {
  // Coin module
  coinadd: hasAdministratorPermission,
  coinremove: hasAdministratorPermission,

  // TempVoice module
  voicesetup: hasAdministratorPermission,

  // WordChain module
  wcstart: hasAdministratorPermission,
  wcreset: hasAdministratorPermission,

  // Webhook module
  whcreate: hasManageWebhooksPermission,
  whremove: hasManageWebhooksPermission,
  whlist: hasManageWebhooksPermission,
  whsend: hasManageWebhooksPermission,

  // Ticket module
  reportsetup: hasAdministratorPermission,
  feedbacksetup: hasAdministratorPermission,
  reportlist: hasAdministratorPermission,
  feedbacklist: hasAdministratorPermission,
  closeticket: hasAdministratorPermission,

  // OnlyMedia module
  onlymedia: hasAdministratorPermission,
  onlymedialist: hasAdministratorPermission,

  // Stat module
  statsetup: hasAdministratorPermission,
  stat: hasAdministratorPermission,

  // Log module
  log: hasAdministratorPermission,
  loglist: hasAdministratorPermission,

  // Greet module
  greet: hasAdministratorPermission,
  greetlist: hasAdministratorPermission,

  // Confession module
  cfssetup: hasAdministratorPermission,
  cfsinfo: hasAdministratorPermission,
  cfslist: hasAdministratorPermission
};

/**
 * Check if a member has permission to use a specific command
 * @param {Object} member - Discord member
 * @param {string} commandName - Command name (without prefix)
 * @returns {boolean} True if member has permission
 */
export function checkCommandPermission(member, commandName) {
  const permissionCheck = COMMAND_PERMISSIONS[commandName];
  if (!permissionCheck) {
    // Command doesn't require special permission
    return true;
  }
  return permissionCheck(member);
}

/**
 * Filter commands based on member permissions
 * @param {Object} member - Discord member
 * @param {string[]} commandNames - Array of command names
 * @returns {string[]} Filtered array of commands member has permission for
 */
export function filterCommandsByPermission(member, commandNames) {
  return commandNames.filter(cmd => checkCommandPermission(member, cmd));
}

/**
 * Get all admin commands for a module
 * @param {string[]} allCommands - All commands in the module
 * @returns {string[]} Commands that require special permissions
 */
export function getAdminCommands(allCommands) {
  return allCommands.filter(cmd => Object.prototype.hasOwnProperty.call(COMMAND_PERMISSIONS, cmd));
}

/**
 * Get all user commands for a module
 * @param {string[]} allCommands - All commands in the module
 * @returns {string[]} Commands that don't require special permissions
 */
export function getUserCommands(allCommands) {
  return allCommands.filter(cmd => !Object.prototype.hasOwnProperty.call(COMMAND_PERMISSIONS, cmd));
}

