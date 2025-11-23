/**
 * Feature Commands Loader
 * Tự động load tất cả commands từ các feature folders
 */

import { fileURLToPath, pathToFileURL } from 'url';
import { dirname, join } from 'path';
import { readdirSync } from 'fs';
import { logger } from '../shared/utils/logger.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

/**
 * Load tất cả commands từ feature folders
 * @param {Client} client - Discord client
 * @returns {Promise<number>} Số lượng commands đã load
 */
export async function loadFeatureCommands(client) {
  logger.info('Đang tải commands từ features...', {
    module: 'FeatureLoader',
    function: 'loadFeatureCommands'
  });

  let commandCount = 0;

  // Thu thập tất cả command files từ feature folders
  const commandFiles = [];

  const collectCommandFiles = (currentDir, relativeBase = '') => {
    const entries = readdirSync(currentDir, { withFileTypes: true });

    for (const entry of entries) {
      const absPath = join(currentDir, entry.name);
      const relPath = relativeBase ? `${relativeBase}/${entry.name}` : entry.name;

      if (entry.isDirectory()) {
        // Chỉ scan vào thư mục commands
        if (entry.name === 'commands') {
          collectCommandFiles(absPath, relPath);
        } else {
          // Recursively scan feature subfolders
          collectCommandFiles(absPath, relPath);
        }
        continue;
      }

      if (!entry.isFile()) continue;
      if (!entry.name.endsWith('.js')) continue;

      // Chỉ collect files trong thư mục commands
      if (relPath.includes('/commands/') || relPath.startsWith('commands/')) {
        commandFiles.push({ absPath, relPath });
      }
    }
  };

  // Scan tất cả feature folders
  collectCommandFiles(__dirname);

  logger.info(`Tìm thấy ${commandFiles.length} command files trong features`, {
    module: 'FeatureLoader',
    function: 'loadFeatureCommands',
    files: commandFiles.map(f => f.relPath)
  });

  // Load từng command
  for (const { absPath, relPath } of commandFiles) {
    try {
      const fileUrl = pathToFileURL(absPath).href;
      const command = await import(fileUrl);

      if (command.default && command.default.name) {
        // Set command theo name
        client.commands.set(command.default.name, command.default);
        commandCount++;

        // Set aliases nếu có
        if (command.default.aliases && Array.isArray(command.default.aliases)) {
          for (const alias of command.default.aliases) {
            client.commands.set(alias, command.default);
          }
          logger.info(
            `Đã tải feature command: ${command.default.name} (bí danh: ${command.default.aliases.join(', ')}) (${relPath})`,
            {
              module: 'FeatureLoader',
              function: 'loadFeatureCommands',
              commandName: command.default.name,
              filePath: relPath,
              aliases: command.default.aliases
            }
          );
        } else {
          logger.info(`Đã tải feature command: ${command.default.name} (${relPath})`, {
            module: 'FeatureLoader',
            function: 'loadFeatureCommands',
            commandName: command.default.name,
            filePath: relPath
          });
        }
      } else {
        logger.warn(`File ${relPath} không export command hợp lệ`, {
          module: 'FeatureLoader',
          function: 'loadFeatureCommands',
          filePath: relPath
        });
      }
    } catch (error) {
      logger.error(`Lỗi khi tải feature command ${relPath}`, error, {
        module: 'FeatureLoader',
        function: 'loadFeatureCommands',
        filePath: relPath
      });
    }
  }

  logger.info(`Đã tải ${commandCount} feature commands!`, {
    module: 'FeatureLoader',
    function: 'loadFeatureCommands'
  });

  return commandCount;
}
