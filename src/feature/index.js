/**
 * Feature Commands Loader
 * Tự động load tất cả commands từ các feature folders
 * Optimized version with better structure and error handling
 */

import { fileURLToPath, pathToFileURL } from 'url';
import { dirname, join } from 'path';
import { readdirSync } from 'fs';
import { logger } from '../shared/utils/logger.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Constants
const COMMANDS_FOLDER = 'commands';
const JS_EXTENSION = '.js';

/**
 * @typedef {Object} CommandFile
 * @property {string} absPath - Absolute path to file
 * @property {string} relPath - Relative path from features root
 */

/**
 * @typedef {Object} CommandModule
 * @property {Object} default - Default export containing command
 * @property {string} default.name - Command name
 * @property {string[]} [default.aliases] - Command aliases
 */

/**
 * Validate client parameter
 * @param {any} client - Discord client
 * @throws {Error} If client is invalid
 */
function validateClient(client) {
  if (!client) {
    throw new Error('Client is required');
  }
  if (!client.commands) {
    throw new Error('Client must have commands collection');
  }
  if (typeof client.commands.set !== 'function') {
    throw new Error('Client commands must be a Collection with set method');
  }
}

/**
 * Check if file is a valid command file
 * @param {string} fileName - File name
 * @returns {boolean} True if valid command file
 */
function isValidCommandFile(fileName) {
  return (
    fileName.endsWith(JS_EXTENSION) && !fileName.includes('.test.') && !fileName.includes('.spec.')
  );
}

/**
 * Check if path contains commands folder
 * @param {string} relPath - Relative path
 * @returns {boolean} True if in commands folder
 */
function isInCommandsFolder(relPath) {
  return relPath.includes(`/${COMMANDS_FOLDER}/`) || relPath.startsWith(`${COMMANDS_FOLDER}/`);
}

/**
 * Recursively collect all command files from feature directories
 * @param {string} currentDir - Current directory to scan
 * @param {string} relativeBase - Relative base path
 * @returns {CommandFile[]} Array of command files
 */
function collectCommandFiles(currentDir, relativeBase = '') {
  const commandFiles = [];

  try {
    const entries = readdirSync(currentDir, { withFileTypes: true });

    for (const entry of entries) {
      const absPath = join(currentDir, entry.name);
      const relPath = relativeBase ? `${relativeBase}/${entry.name}` : entry.name;

      // Skip hidden files/directories
      if (entry.name.startsWith('.')) continue;

      if (entry.isDirectory()) {
        // Prioritize commands folders
        if (entry.name === COMMANDS_FOLDER) {
          commandFiles.push(...collectCommandFiles(absPath, relPath));
        } else {
          // Recursively scan other feature subfolders
          commandFiles.push(...collectCommandFiles(absPath, relPath));
        }
      } else if (entry.isFile() && isValidCommandFile(entry.name)) {
        // Only collect files in commands folders
        if (isInCommandsFolder(relPath)) {
          commandFiles.push({ absPath, relPath });
        }
      }
    }
  } catch (error) {
    logger.warn(`Failed to scan directory ${currentDir}`, {
      error: error.message,
      module: 'FeatureLoader',
      function: 'collectCommandFiles'
    });
  }

  return commandFiles;
}

/**
 * Load and register a single command
 * @param {CommandFile} commandFile - Command file info
 * @param {Client} client - Discord client
 * @returns {Promise<boolean>} True if successfully loaded
 */
async function loadCommandFile(commandFile, client) {
  const { absPath, relPath } = commandFile;

  try {
    // Create file URL for ES modules
    const fileUrl = pathToFileURL(absPath).href;

    // Dynamically import the command module
    const commandModule = await import(fileUrl);

    // Validate command structure
    if (!commandModule.default) {
      logger.warn(`Command file ${relPath} has no default export`, {
        module: 'FeatureLoader',
        function: 'loadCommandFile',
        filePath: relPath
      });
      return false;
    }

    const command = commandModule.default;

    if (!command.name || typeof command.name !== 'string') {
      logger.warn(`Command file ${relPath} has invalid or missing name`, {
        module: 'FeatureLoader',
        function: 'loadCommandFile',
        filePath: relPath,
        command: command
      });
      return false;
    }

    // Register main command
    client.commands.set(command.name, command);

    // Register aliases if present
    let aliases = [];
    if (command.aliases && Array.isArray(command.aliases)) {
      aliases = command.aliases.filter(
        alias => typeof alias === 'string' && alias.trim().length > 0
      );

      for (const alias of aliases) {
        client.commands.set(alias, command);
      }
    }

    // Log successful loading
    const aliasText = aliases.length > 0 ? ` (bí danh: ${aliases.join(', ')})` : '';
    logger.info(`Đã tải feature command: ${command.name}${aliasText} (${relPath})`, {
      module: 'FeatureLoader',
      function: 'loadCommandFile',
      commandName: command.name,
      filePath: relPath,
      aliases: aliases.length > 0 ? aliases : undefined
    });

    return true;
  } catch (error) {
    logger.error(`Failed to load feature command ${relPath}`, error, {
      module: 'FeatureLoader',
      function: 'loadCommandFile',
      filePath: relPath,
      errorType: error.name
    });
    return false;
  }
}

/**
 * Load tất cả commands từ feature folders
 * @param {Client} client - Discord client
 * @returns {Promise<number>} Số lượng commands đã load thành công
 * @throws {Error} Nếu client không hợp lệ
 */
export async function loadFeatureCommands(client) {
  // Validate inputs
  validateClient(client);

  logger.info('Đang tải commands từ features...', {
    module: 'FeatureLoader',
    function: 'loadFeatureCommands'
  });

  // Collect all command files
  const commandFiles = collectCommandFiles(__dirname);

  logger.info(`Tìm thấy ${commandFiles.length} command files trong features`, {
    module: 'FeatureLoader',
    function: 'loadFeatureCommands',
    fileCount: commandFiles.length,
    files: commandFiles.map(f => f.relPath)
  });

  if (commandFiles.length === 0) {
    logger.warn('Không tìm thấy command files nào trong features', {
      module: 'FeatureLoader',
      function: 'loadFeatureCommands'
    });
    return 0;
  }

  // Load commands concurrently for better performance
  const loadPromises = commandFiles.map(file => loadCommandFile(file, client));
  const results = await Promise.allSettled(loadPromises);

  // Count successful loads
  const successfulLoads = results.filter(
    result => result.status === 'fulfilled' && result.value === true
  ).length;

  const failedLoads = results.filter(
    result =>
      result.status === 'rejected' || (result.status === 'fulfilled' && result.value === false)
  ).length;

  // Log summary
  logger.info(`Đã tải ${successfulLoads} feature commands thành công`, {
    module: 'FeatureLoader',
    function: 'loadFeatureCommands',
    successful: successfulLoads,
    failed: failedLoads,
    total: commandFiles.length
  });

  if (failedLoads > 0) {
    logger.warn(`${failedLoads} command files thất bại khi load`, {
      module: 'FeatureLoader',
      function: 'loadFeatureCommands'
    });
  }

  return successfulLoads;
}
