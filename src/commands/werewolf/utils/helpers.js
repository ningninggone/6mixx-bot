/**
 * Werewolf Module Helper Functions
 * Pure utility functions without side effects
 */

import { ROLES, PLAYER_LIMITS } from './constants.js';

/**
 * Check if a role exists in the game
 * @param {Object} game - WerewolfGame instance
 * @param {string} roleId - Role ID to check
 * @returns {boolean} True if role exists
 */
export function hasRole(game, roleId) {
  return game.players.some(p => p.role === roleId && p.isAlive);
}

/**
 * Check if a role is a wolf role
 * @param {string} roleId - Role ID
 * @returns {boolean} True if wolf role
 */
export function isWolfRole(roleId) {
  return [ROLES.WEREWOLF, ROLES.SLEEP_WOLF, ROLES.CURSE_WOLF].includes(roleId);
}

/**
 * Get display name for a phase
 * @param {string} phase - Phase string
 * @returns {string} Display name
 */
export function getPhaseDisplayName(phase) {
  if (phase === 'lobby') return 'Phòng Chờ';
  if (phase.startsWith('night-')) return `Đêm ${phase.split('-')[1]}`;
  if (phase.startsWith('day-')) return `Ngày ${phase.split('-')[1]}`;
  return phase;
}

/**
 * Validate player count is within limits
 * @param {number} count - Player count
 * @returns {{ valid: boolean, reason?: string }}
 */
export function validatePlayerCount(count) {
  if (count < PLAYER_LIMITS.MIN) {
    return { valid: false, reason: 'not_enough' };
  }
  if (count > PLAYER_LIMITS.MAX) {
    return { valid: false, reason: 'too_many' };
  }
  return { valid: true };
}

/**
 * Check if user is host or admin
 * @param {string} userId - User ID
 * @param {string} hostId - Host ID
 * @param {boolean} isAdmin - Whether user is admin
 * @returns {boolean} True if authorized
 */
export function isHostOrAdmin(userId, hostId, isAdmin) {
  return userId === hostId || isAdmin;
}

/**
 * Delay utility for async operations
 * @param {number} ms - Milliseconds to delay
 * @returns {Promise} Promise that resolves after delay
 */
export function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Format countdown time display
 * @param {number} seconds - Remaining seconds
 * @returns {string} Formatted time string
 */
export function formatCountdown(seconds) {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

/**
 * Get alive players in game
 * @param {Object} game - Game object
 * @returns {Array} Array of alive players
 */
export function getAlivePlayers(game) {
  return game.players.filter(p => p.isAlive);
}

/**
 * Get player by user ID
 * @param {Object} game - Game object
 * @param {string} userId - User ID
 * @returns {Object|null} Player object or null
 */
export function getPlayerByUserId(game, userId) {
  return game.players.find(p => p.userId === userId) || null;
}

/**
 * Get wolf players
 * @param {Object} game - Game object
 * @returns {Array} Array of wolf players
 */
export function getWolfPlayers(game) {
  return game.players.filter(p => isWolfRole(p.role) && p.isAlive);
}

/**
 * Delay with skip condition check
 * @param {number} ms - Milliseconds to delay
 * @param {Function} checkFunction - Async function that returns true to skip
 * @param {Object} channel - Optional Discord channel for countdown
 * @returns {Promise} Promise that resolves after delay or skip
 */
export async function delayWithSkip(ms, checkFunction, channel = null) {
  const checkInterval = 1000; // Check every 1 second
  const totalIterations = Math.ceil(ms / checkInterval);

  for (let i = 0; i < totalIterations; i++) {
    // Check if we should skip
    const shouldSkip = await checkFunction();
    if (shouldSkip) {
      return; // Skip remaining time
    }

    // Optional: Send countdown to channel every 10 seconds
    if (channel && i % 10 === 0 && i > 0) {
      const remainingTime = Math.ceil((totalIterations - i) * (checkInterval / 1000));
      if (remainingTime > 0 && remainingTime % 10 === 0) {
        await channel.send(`⏰ Còn **${remainingTime}s**...`).catch(() => {});
      }
    }

    await delay(checkInterval);
  }
}

/**
 * Create player selection buttons
 * @param {Array} players - Array of player objects
 * @param {string} prefix - Button custom ID prefix
 * @param {string} gameId - Game ID
 * @returns {Array} Array of ButtonBuilder objects
 */
export function createPlayerButtons(players, prefix, gameId) {
  const { ButtonBuilder, ButtonStyle } = require('discord.js');
  return players.map(p =>
    new ButtonBuilder()
      .setCustomId(`${prefix}_${p.userId}_${gameId}`)
      .setLabel(p.displayName || p.username)
      .setStyle(ButtonStyle.Primary)
  );
}

/**
 * Create button rows (max 5 buttons per row)
 * @param {Array} buttons - Array of ButtonBuilder objects
 * @returns {Array} Array of ActionRowBuilder objects
 */
export function createButtonRows(buttons) {
  const { ActionRowBuilder } = require('discord.js');
  const rows = [];
  for (let i = 0; i < buttons.length; i += 5) {
    const row = new ActionRowBuilder().addComponents(buttons.slice(i, i + 5));
    rows.push(row);
  }
  return rows;
}
