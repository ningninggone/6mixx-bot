/**
 * Load Shop Commands
 * Registers shop commands with the client
 */

import { shopCommand } from './commands/shop.js';
import { buyCommand } from './commands/buy.js';
import { baloCommand } from './commands/balo.js';
import { logger } from '../../../shared/utils/logger.js';

/**
 * Load and register shop commands
 * @param {Client} client - Discord client
 * @param {Collection} commands - Commands collection
 */
export async function loadShopCommands(client, commands) {
  logger.info('Loading shop commands...', {
    module: 'ShopCommandsLoader',
    function: 'loadShopCommands'
  });

  const shopCommands = [shopCommand, buyCommand, baloCommand];

  for (const command of shopCommands) {
    try {
      if (command && command.name) {
        commands.set(command.name, command);

        // Register aliases
        if (command.aliases && Array.isArray(command.aliases)) {
          for (const alias of command.aliases) {
            commands.set(alias, command);
          }
        }

        logger.info(`Loaded shop command: ${command.name}`, {
          module: 'ShopCommandsLoader',
          function: 'loadShopCommands',
          command: command.name,
          aliases: command.aliases || []
        });
      } else {
        logger.warn('Invalid command structure', {
          module: 'ShopCommandsLoader',
          function: 'loadShopCommands',
          command
        });
      }
    } catch (error) {
      logger.error(`Failed to load shop command: ${command?.name || 'unknown'}`, error, {
        module: 'ShopCommandsLoader',
        function: 'loadShopCommands',
        command: command?.name
      });
    }
  }

  logger.info(`Successfully loaded ${shopCommands.length} shop commands`, {
    module: 'ShopCommandsLoader',
    function: 'loadShopCommands'
  });
}
