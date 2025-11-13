/**
 * Stat Module Helper Functions
 * Pure utility functions without side effects
 */

/**
 * Parse role ID from mention or plain ID
 * @param {string} input - Role mention or ID
 * @returns {string} Role ID
 */
export function parseRoleId(input) {
  if (input.startsWith('<@&') && input.endsWith('>')) {
    return input.slice(3, -1);
  }
  return input;
}

/**
 * Update number in channel name while keeping the format
 * @param {string} currentName - Current channel name
 * @param {number} newCount - New count to update
 * @returns {string} Updated channel name
 */
export function updateNumberInChannelName(currentName, newCount) {
  // Find the last number in the name
  const match = currentName.match(/(\d+)\s*$/);

  if (match) {
    // Replace the last number with new count
    return currentName.replace(/(\d+)\s*$/, String(newCount));
  }

  // If no number found, append the count
  return `${currentName} ${newCount}`;
}

/**
 * Count non-bot members in guild
 * @param {Object} guild - Discord guild
 * @returns {number} Count of human members
 */
export function countHumanMembers(guild) {
  return guild.members.cache.filter(m => !m.user.bot).size;
}

/**
 * Count non-bot members in a role
 * @param {Object} role - Discord role
 * @returns {number} Count of human members in role
 */
export function countHumanMembersInRole(role) {
  return role.members.filter(m => !m.user.bot).size;
}

