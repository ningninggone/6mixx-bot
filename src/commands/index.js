import { fileURLToPath, pathToFileURL } from 'url';
import { dirname, join } from 'path';
import { readdirSync } from 'fs';
import { logger } from '../utils/logger.js';
import { loadShopCommands } from '../feature/coin/shop/loadCommands.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

/**
 * Load tất cả commands từ thư mục commands
 */
export async function loadCommands(client) {
  logger.info('Đang tải lệnh...', {
    module: 'CommandsLoader',
    function: 'loadCommands'
  });

  let commandCount = 0;

  // Thu thập tất cả file .js (đệ quy)
  const collectedFiles = [];

  const collectJsFiles = (currentDir, relativeBase = '') => {
    const entries = readdirSync(currentDir, { withFileTypes: true });
    for (const entry of entries) {
      const absPath = join(currentDir, entry.name);
      const relPath = relativeBase ? `${relativeBase}/${entry.name}` : entry.name;

      if (entry.isDirectory()) {
        collectJsFiles(absPath, relPath);
        continue;
      }

      if (!entry.isFile()) continue;
      if (!entry.name.endsWith('.js')) continue;
      // Bỏ qua chính file index.js để tránh tự import
      if (absPath === join(__dirname, 'index.js')) continue;
      // Bỏ qua shop commands cũ đã được refactor vào feature
      const fileName = entry.name;
      if (['shop.js', 'buy.js', 'balo.js'].includes(fileName) ||
          absPath.includes(join(__dirname, 'coin', 'commands', 'shop.js')) ||
          absPath.includes(join(__dirname, 'coin', 'commands', 'buy.js')) ||
          absPath.includes(join(__dirname, 'coin', 'commands', 'balo.js'))) {
        continue;
      }

      collectedFiles.push({ absPath, relPath });
    }
  };

  collectJsFiles(__dirname);

  // Load shop commands from feature
  await loadShopCommands(client, client.commands);

  for (const { absPath, relPath } of collectedFiles) {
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
            `Đã tải: ${command.default.name} (bí danh: ${command.default.aliases.join(', ')}) (${relPath})`,
            {
              module: 'CommandsLoader',
              function: 'loadCommands',
              commandName: command.default.name,
              filePath: relPath
            }
          );
        } else {
          logger.info(`Đã tải: ${command.default.name} (${relPath})`, {
            module: 'CommandsLoader',
            function: 'loadCommands',
            commandName: command.default.name,
            filePath: relPath
          });
        }
      }
    } catch (error) {
      logger.error(`Lỗi khi tải ${relPath}`, error, {
        module: 'CommandsLoader',
        function: 'loadCommands',
        filePath: relPath
      });
    }
  }

  logger.info(`Đã tải ${commandCount} lệnh!`, {
    module: 'CommandsLoader',
    function: 'loadCommands'
  });
}
