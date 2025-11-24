/**
 * Management Coin Feature Index
 * Exports commands and handlers for coin management operations (add/remove)
 */

// Export commands
export { default as coinAdd } from './commands/coinadd.js';
export { default as coinRemove } from './commands/coinremove.js';

// Export handlers
export { managementHandler } from './ManagementHandler.js';
